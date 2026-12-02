"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, Lock } from "lucide-react";
import { EVENT_CONFIG } from "@/config/event";
import { Countdown } from "@/components/Countdown";
import { MagneticLink } from "@/components/MagneticButton";

const TRUST_FACTS = [
  EVENT_CONFIG.participation.format,
  `${EVENT_CONFIG.categories.length} Tracks`,
  "Winner, 1st & 2nd Runner-up",
  "Participation e-certificates",
];

export function HeroActionsAndCountdown() {
  const [closed, setClosed] = useState(false);

  return (
    <div className="space-y-5">
      {/* Primary & Secondary CTAs */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
        {closed ? (
          <button
            type="button"
            aria-disabled="true"
            onClick={(e) => e.preventDefault()}
            title={`Submissions closed on ${EVENT_CONFIG.dates.deadlineDisplay}`}
            className="inline-flex w-full sm:w-auto justify-center min-h-[48px] cursor-not-allowed items-center gap-2 border border-ink/50 bg-sage/60 px-6 py-3 font-mono text-xs sm:text-sm font-semibold uppercase tracking-wider text-charcoal opacity-85"
          >
            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
            Submissions Closed
          </button>
        ) : (
          <MagneticLink
            href="/submit"
            className="group inline-flex w-full sm:w-auto justify-center min-h-[48px] items-center gap-2 border border-ink bg-lime px-6 py-3 font-mono text-xs sm:text-sm font-semibold uppercase tracking-wider text-ink shadow-hard transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5"
          >
            Submit Your Innovation
            <ArrowUpRight
              className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </MagneticLink>
        )}

        <Link
          href="/showcase"
          className="group inline-flex w-full sm:w-auto justify-center min-h-[48px] items-center gap-2 border border-ink bg-paper px-6 py-3 font-mono text-xs sm:text-sm font-semibold uppercase tracking-wider text-ink transition-colors hover:bg-sage/50 active:translate-y-px"
        >
          Explore Innovations
          <ArrowRight
            className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </Link>
      </div>

      {/* Closed state helper line */}
      {closed && (
        <p className="font-mono text-xs text-forest">
          Submissions closed on {EVENT_CONFIG.dates.deadlineDisplay}. Public showcase entries remain open for browsing.
        </p>
      )}

      {/* Verified event trust strip */}
      <ul
        aria-label="Verified participation highlights"
        className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 font-mono text-[10.5px] uppercase tracking-wider text-charcoal border-y border-ink/15 py-2.5"
      >
        {TRUST_FACTS.map((fact) => (
          <li key={fact} className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-forest shrink-0" aria-hidden="true" />
            <span>{fact}</span>
          </li>
        ))}
      </ul>

      {/* Balanced 12-col sub-grid: Countdown + Event Brief side-by-side on desktop */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-7 flex">
          <Countdown onClosedChange={setClosed} />
        </div>

        <dl className="xl:col-span-5 border border-ink bg-paper/90 p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 font-mono text-[11px]">
          <div className="flex items-center justify-between gap-2 border-b border-ink/15 pb-1.5">
            <dt className="uppercase tracking-widest text-charcoal">Event Date</dt>
            <dd className="font-semibold text-ink text-right">{EVENT_CONFIG.dates.eventDateDisplay}</dd>
          </div>
          <div className="flex items-center justify-between gap-2 border-b border-ink/15 pb-1.5">
            <dt className="uppercase tracking-widest text-charcoal">Host</dt>
            <dd className="font-semibold text-ink text-right">Shahpur Campus</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="uppercase tracking-widest text-charcoal">Registration</dt>
            <dd className="font-semibold text-forest text-right">No login needed</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
