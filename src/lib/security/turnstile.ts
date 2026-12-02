export interface BotCheckInput {
  turnstileToken?: string;
  honeypot?: string;
  startedAt?: number;
  remoteIp?: string;
  minElapsedMs?: number;
}

export interface BotCheckResult {
  ok: boolean;
  reason?: string;
}

export async function verifyBotProtection(
  input: BotCheckInput
): Promise<BotCheckResult> {
  // 1. Honeypot check
  if (input.honeypot && input.honeypot.trim().length > 0) {
    return { ok: false, reason: "Automated submission rejected." };
  }

  // 2. Minimum time-to-submit check (default 2.5s)
  const minMs = input.minElapsedMs ?? 2500;
  if (typeof input.startedAt === "number") {
    const elapsed = Date.now() - input.startedAt;
    if (elapsed < minMs) {
      return { ok: false, reason: "Submission completed too quickly." };
    }
  }

  // 3. Cloudflare Turnstile server-side check when configured
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (secret) {
    if (!input.turnstileToken) {
      return { ok: false, reason: "Verification challenge token missing." };
    }

    const body = new URLSearchParams({
      secret,
      response: input.turnstileToken,
      ...(input.remoteIp ? { remoteip: input.remoteIp } : {}),
    });

    const resp = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      }
    );

    if (!resp.ok) {
      return { ok: false, reason: "Turnstile verification service error." };
    }
    const data = (await resp.json()) as { success?: boolean };
    if (!data.success) {
      return { ok: false, reason: "Turnstile verification failed." };
    }
  }

  return { ok: true };
}
