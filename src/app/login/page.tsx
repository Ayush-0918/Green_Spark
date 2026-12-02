"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { EVENT_CONFIG } from "@/config/event";

export default function StaffLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError(
        "Supabase credentials are not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
      );
      return;
    }

    setLoading(true);
    try {
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (authErr) {
        setError(authErr.message);
        return;
      }
      router.push("/admin");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-paper min-h-dvh-screen flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full border border-ink bg-mint p-6 sm:p-8 space-y-6">
        <div className="space-y-1 border-b border-ink/20 pb-4">
          <div className="font-mono text-xs uppercase tracking-widest text-forest">
            {EVENT_CONFIG.name} · STAFF ACCESS
          </div>
          <h1 className="font-serif text-3xl text-forest">
            Admin &amp; Judge Sign In
          </h1>
          <p className="text-xs text-charcoal">
            Public participants do not need an account to browse or submit.
          </p>
        </div>

        {error && (
          <div role="alert" className="border border-ink bg-paper p-3 text-xs text-ink">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="staff-email"
              className="block font-mono text-xs uppercase tracking-wider text-ink mb-1"
            >
              Email
            </label>
            <input
              id="staff-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              enterKeyHint="next"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[48px] border border-ink bg-paper px-3 py-2.5 text-base sm:text-sm text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="staff-password"
              className="block font-mono text-xs uppercase tracking-wider text-ink mb-1"
            >
              Password
            </label>
            <input
              id="staff-password"
              type="password"
              autoComplete="current-password"
              enterKeyHint="done"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[48px] border border-ink bg-paper px-3 py-2.5 text-base sm:text-sm text-ink"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] border border-ink bg-lime py-3 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
