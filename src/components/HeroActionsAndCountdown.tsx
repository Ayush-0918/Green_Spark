"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Lock } from "lucide-react";
import { EVENT_CONFIG } from "@/config/event";
import { Countdown } from "@/components/Countdown";
import { MagneticLink } from "@/components/MagneticButton";

export function HeroActionsAndCountdown() {
  const [closed, setClosed] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 pt-1">
        {closed ? (
          <button
            type="button"
            disabled
            aria-disabled="true"
            title={`Submissions closed on ${EVENT_CONFIG.dates.deadlineDisplay}`}
            className="inline-flex w-full sm:w-auto justify-center min-h-[48px] cursor-not-allowed items-center gap-2 border border-ink/40 bg-sage/50 px-6 py-3.5 font-mono text-xs sm:text-sm font-semibold uppercase tracking-wider text-charcoal opacity-80"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            Submissions Closed
          </button>
        ) : (
          <MagneticLink
            href="/submit"
            className="group inline-flex w-full sm:w-auto justify-center min-h-[48px] items-center gap-2 border border-ink bg-lime px-6 py-3.5 font-mono text-xs sm:text-sm font-semibold uppercase tracking-wider text-ink shadow-hard transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0 active:translate-y-0"
          >
            Submit Your Innovation
            <ArrowUpRight
              className="h-4 w-4 transition-transform duration-200 group-hover:rotate-45"
              aria-hidden="true"
            />
          </MagneticLink>
        )}

        <Link
          href="/showcase"
          className="group inline-flex w-full sm:w-auto justify-center min-h-[48px] items-center gap-2 border border-ink bg-paper px-6 py-3.5 font-mono text-xs sm:text-sm font-semibold uppercase tracking-wider text-ink transition-colors hover:bg-sage/50"
        >
          Explore Innovations
          <ArrowRight
            className="h-4 w-4 transition-transform group-hover:translate-x-1"
            aria-hidden="true"
          />
        </Link>
      </div>

      {closed && (
        <p className="font-mono text-xs text-forest">
          Submission window closed at {EVENT_CONFIG.dates.deadlineDisplay}. Public
          showcase remains open for browsing.
        </p>
      )}

      <div>
        <Countdown onClosedChange={setClosed} />
      </div>
    </div>
  );
}
