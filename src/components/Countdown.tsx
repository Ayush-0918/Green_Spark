"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EVENT_CONFIG } from "@/config/event";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { EASE_EDITORIAL, useTabVisible } from "@/components/Motion";

export interface TimeLeftState {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
  closed: boolean;
}

export function computeTimeLeft(deadlineISO: string): TimeLeftState {
  const target = new Date(deadlineISO).getTime();
  const now = Date.now();
  const diff = target - now;

  if (Number.isNaN(target) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0, closed: true };
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return { days, hours, minutes, seconds, totalMs: diff, closed: false };
}

const emptySubscribe = () => () => {};

/**
 * Single clipped fixed-size cell per character so digits never collide or ghost mid-roll.
 */
function SingleDigitRoll({
  char,
  reduced,
}: {
  char: string;
  reduced: boolean;
}) {
  if (reduced) {
    return (
      <span className="inline-flex w-[0.65em] justify-center tabular-nums">
        {char}
      </span>
    );
  }

  return (
    <span className="relative inline-flex h-[1.15em] w-[0.65em] items-center justify-center overflow-hidden tabular-nums">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={char}
          initial={{ y: "85%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: "-85%", opacity: 0 }}
          transition={{ duration: 0.22, ease: EASE_EDITORIAL }}
          className="absolute inset-0 flex items-center justify-center"
        >
          {char}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function TwoDigitCell({ value, reduced }: { value: string; reduced: boolean }) {
  const chars = value.split("");
  return (
    <span className="inline-flex items-center">
      {chars.map((c, idx) => (
        <SingleDigitRoll key={idx} char={c} reduced={reduced} />
      ))}
    </span>
  );
}

export function Countdown({
  deadlineISO = EVENT_CONFIG.dates.deadlineISO,
  submissionOpen = true,
  onClosedChange,
}: {
  deadlineISO?: string;
  submissionOpen?: boolean;
  onClosedChange?: (closed: boolean) => void;
}) {
  const reduced = useReducedMotion();
  const tabVisible = useTabVisible();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [timeLeft, setTimeLeft] = useState<TimeLeftState>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    totalMs: 43_200_000,
    closed: false,
  });

  useEffect(() => {
    if (!tabVisible) return;
    const initTimer = setTimeout(() => {
      setTimeLeft(computeTimeLeft(deadlineISO));
    }, 0);
    const id = setInterval(() => {
      setTimeLeft(computeTimeLeft(deadlineISO));
    }, 1000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(id);
    };
  }, [deadlineISO, tabVisible]);

  const isClosed = !submissionOpen || (mounted && timeLeft.closed);

  useEffect(() => {
    onClosedChange?.(isClosed);
  }, [isClosed, onClosedChange]);

  if (isClosed) {
    return (
      <div
        className="inline-flex items-center gap-3 border border-ink bg-forest px-4 py-3 text-paper"
        role="status"
        aria-live="polite"
      >
        <span className="h-2 w-2 rounded-full bg-lime shrink-0" />
        <span className="font-mono text-xs uppercase tracking-widest">
          Submissions closed — Deadline {EVENT_CONFIG.dates.deadlineDisplay}
        </span>
      </div>
    );
  }

  const pad = (n: number) => String(n).padStart(2, "0");
  const under1Hour = mounted && timeLeft.totalMs > 0 && timeLeft.totalMs < 3_600_000;
  const under24Hours =
    mounted && timeLeft.totalMs > 0 && timeLeft.totalMs < 86_400_000;

  return (
    <div
      className={`border border-ink p-3.5 sm:p-5 w-full sm:w-auto sm:inline-block max-w-full ${
        under1Hour ? "bg-ink text-paper" : "bg-mint text-ink"
      }`}
      aria-label="Countdown to submission deadline"
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-2 sm:gap-4 border-b pb-2 mb-3 min-h-[34px] ${
          under1Hour ? "border-paper/20" : "border-ink/20"
        }`}
      >
        <span
          className={`font-mono text-[11px] uppercase tracking-widest ${
            under1Hour ? "text-paper/80" : "text-charcoal"
          }`}
        >
          Submission Window
        </span>

        {under1Hour ? (
          <span className="inline-flex min-h-[24px] items-center gap-1.5 border border-lime bg-lime px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink">
            <span className="h-2 w-2 rounded-full bg-ink animate-pulse" />
            Final Hour · IST
          </span>
        ) : under24Hours ? (
          <span className="inline-flex min-h-[24px] items-center gap-1.5 border border-ink bg-lime px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink">
            <span className="h-2 w-2 rounded-full bg-ink animate-pulse" />
            &lt; 24h Left · IST
          </span>
        ) : (
          <span className="inline-flex min-h-[24px] items-center gap-1.5 border border-transparent py-0.5 font-mono text-[11px] uppercase tracking-wider text-forest font-semibold">
            <span className="h-2 w-2 rounded-full bg-emerald" />
            Open · IST
          </span>
        )}
      </div>

      <div className="grid grid-cols-4 gap-2 sm:gap-5 font-mono tabular-nums">
        {[
          { label: "Days", value: mounted ? pad(timeLeft.days) : "--" },
          { label: "Hrs", value: mounted ? pad(timeLeft.hours) : "--" },
          { label: "Min", value: mounted ? pad(timeLeft.minutes) : "--" },
          { label: "Sec", value: mounted ? pad(timeLeft.seconds) : "--" },
        ].map((unit) => (
          <div key={unit.label} className="text-left min-w-0">
            <div className="text-xl sm:text-3xl font-semibold leading-none">
              <TwoDigitCell value={unit.value} reduced={reduced} />
            </div>
            <div
              className={`mt-1 text-[10px] uppercase tracking-widest ${
                under1Hour ? "text-paper/75" : "text-charcoal/80"
              }`}
            >
              {unit.label}
            </div>
          </div>
        ))}
      </div>

      <p
        className={`mt-3 pt-2 border-t font-mono text-[11px] ${
          under1Hour
            ? "border-paper/20 text-paper/85"
            : "border-ink/15 text-charcoal"
        }`}
      >
        Closes {EVENT_CONFIG.dates.deadlineDisplay}
      </p>
    </div>
  );
}
