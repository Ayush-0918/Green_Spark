import { getSupabaseAdmin } from "@/lib/supabase/admin";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

const memoryStore = new Map<string, { count: number; resetAt: number }>();

/**
 * Sliding-window / fixed-window rate limiter.
 * Uses Upstash Redis REST API when configured, otherwise Postgres `rate_limits`
 * (or in-memory store when Supabase admin credentials are absent in unit tests).
 */
export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const now = Date.now();
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (upstashUrl && upstashToken) {
    const res = await fetch(`${upstashUrl}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${upstashToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", key],
        ["EXPIRE", key, String(windowSeconds), "NX"],
        ["TTL", key],
      ]),
    });
    if (res.ok) {
      const data = (await res.json()) as Array<{ result: number }>;
      const count = Number(data?.[0]?.result ?? 1);
      const rawTtl = Number(data?.[2]?.result ?? windowSeconds);
      if (rawTtl < 0) {
        // Recover from a previously persisted key with no TTL so it cannot stay locked permanently.
        await fetch(`${upstashUrl}/pipeline`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${upstashToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify([["EXPIRE", key, String(windowSeconds)]]),
        }).catch(() => {});
      }
      const ttlSeconds = rawTtl > 0 ? rawTtl : windowSeconds;
      return {
        allowed: count <= limit,
        remaining: Math.max(0, limit - count),
        resetAt: now + ttlSeconds * 1000,
      };
    }
  }

  // Postgres fallback when Supabase service role is configured
  const admin = getSupabaseAdmin({ optional: true });
  if (admin) {
    const { data: existing } = await admin
      .from("rate_limits")
      .select("count, reset_at")
      .eq("key", key)
      .maybeSingle();

    const resetMs = existing?.reset_at
      ? new Date(existing.reset_at).getTime()
      : 0;

    if (!existing || resetMs <= now) {
      const nextReset = new Date(now + windowSeconds * 1000).toISOString();
      await admin.from("rate_limits").upsert({
        key,
        count: 1,
        reset_at: nextReset,
      });
      return {
        allowed: 1 <= limit,
        remaining: Math.max(0, limit - 1),
        resetAt: now + windowSeconds * 1000,
      };
    }

    const currentCount = existing.count ?? 0;
    if (currentCount >= limit) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: resetMs,
      };
    }

    const nextCount = currentCount + 1;
    await admin
      .from("rate_limits")
      .update({ count: nextCount })
      .eq("key", key);

    return {
      allowed: nextCount <= limit,
      remaining: Math.max(0, limit - nextCount),
      resetAt: resetMs,
    };
  }

  // In-memory fallback (unit tests / local dev without Supabase)
  const entry = memoryStore.get(key);
  if (!entry || entry.resetAt <= now) {
    const resetAt = now + windowSeconds * 1000;
    memoryStore.set(key, { count: 1, resetAt });
    return { allowed: 1 <= limit, remaining: Math.max(0, limit - 1), resetAt };
  }
  if (entry.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: entry.resetAt,
    };
  }
  entry.count += 1;
  return {
    allowed: entry.count <= limit,
    remaining: Math.max(0, limit - entry.count),
    resetAt: entry.resetAt,
  };
}

export function resetMemoryRateLimits() {
  memoryStore.clear();
}
