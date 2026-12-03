"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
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
  isToday: boolean;
}

const KOLKATA_DAY_FMT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function getKolkataDateKey(ms: number): string {
  return KOLKATA_DAY_FMT.format(new Date(ms));
}

export function computeTimeLeft(
  deadlineISO: string,
  nowMs: number = Date.now()
): TimeLeftState {
  const target = new Date(deadlineISO).getTime();
  const diff = target - nowMs;
  const isToday =
    !Number.isNaN(target) &&
    diff > 0 &&
    getKolkataDateKey(nowMs) === getKolkataDateKey(target - 1);

  if (Number.isNaN(target) || diff <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalMs: 0,
      closed: true,
      isToday: false,
    };
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return { days, hours, minutes, seconds, totalMs: diff, closed: false, isToday };
}

function getEffectiveNowMs(offsetMs: number): number {
  if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") {
    const param = new URLSearchParams(window.location.search).get("__now");
    if (param) {
      const parsed = new Date(param).getTime();
      if (!Number.isNaN(parsed)) return parsed;
    }
  }
  return Date.now() + offsetMs;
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
      <span className="inline-flex w-[0.68em] h-[1.15em] items-center justify-center tabular-nums">
        {char}
      </span>
    );
  }

  return (
    <span className="relative inline-flex h-[1.15em] w-[0.68em] items-center justify-center overflow-hidden tabular-nums">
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
  const serverOffsetRef = useRef(0);
  const [timeLeft, setTimeLeft] = useState<TimeLeftState>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    totalMs: 90_000_000,
    closed: false,
    isToday: false,
  });

  // Sync with /api/time on mount and every 3 minutes; silent fallback to device clock on failure
  useEffect(() => {
    let active = true;
    async function syncServerClock() {
      try {
        const res = await fetch("/api/time", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { nowMs?: number };
        if (active && typeof data.nowMs === "number") {
          serverOffsetRef.current = data.nowMs - Date.now();
          setTimeLeft(computeTimeLeft(deadlineISO, getEffectiveNowMs(serverOffsetRef.current)));
        }
      } catch {
        // Fallback silently to local device clock
      }
    }

    syncServerClock();
    const resyncId = setInterval(syncServerClock, 180_000);
    return () => {
      active = false;
      clearInterval(resyncId);
    };
  }, [deadlineISO]);

  // Tick every second while tab is visible
  useEffect(() => {
    if (!tabVisible) return;
    const initTimer = setTimeout(() => {
      setTimeLeft(computeTimeLeft(deadlineISO, getEffectiveNowMs(serverOffsetRef.current)));
    }, 0);
    const id = setInterval(() => {
      setTimeLeft(computeTimeLeft(deadlineISO, getEffectiveNowMs(serverOffsetRef.current)));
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

  // Single screen-reader summary updated only at minute granularity
  const minuteBucket = `${timeLeft.days}d-${timeLeft.hours}h-${timeLeft.minutes}m`;
  const srRemaining = isClosed
    ? "Submissions closed"
    : !mounted
    ? `Closes ${EVENT_CONFIG.dates.deadlineDisplay}`
    : [
        timeLeft.days > 0 ? `${timeLeft.days} days` : null,
        `${timeLeft.hours} hours`,
        `${timeLeft.minutes} minutes remaining`,
      ]
        .filter(Boolean)
        .join(" ");

  if (isClosed) {
    return (
      <div
        className="w-full border border-ink bg-forest p-4 sm:p-5 text-paper space-y-2"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-lime shrink-0" aria-hidden="true" />
          <span className="font-mono text-xs font-semibold uppercase tracking-widest">
            Submissions Closed
          </span>
        </div>
        <p className="font-mono text-[11px] text-paper/80">
          Closed on {EVENT_CONFIG.dates.deadlineDisplay}. Public showcase remains open.
        </p>
      </div>
    );
  }

  const pad = (n: number) => String(n).padStart(2, "0");
  const under1Hour = mounted && timeLeft.totalMs > 0 && timeLeft.totalMs < 3_600_000;
  const isToday = mounted && timeLeft.isToday;

  return (
    <div
      className={`border border-ink p-3.5 sm:p-4 w-full max-w-full ${
        under1Hour ? "bg-ink text-paper" : "bg-mint text-ink"
      }`}
      aria-label={`Countdown: ${srRemaining}`}
      data-minute-bucket={minuteBucket}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b pb-2 mb-3 min-h-[34px] ${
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
          <span className="inline-flex min-h-[24px] items-center justify-end gap-1.5 border border-lime bg-lime px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink">
            <span className="h-2 w-2 rounded-full bg-ink animate-pulse" aria-hidden="true" />
            Under 1h Left · IST
          </span>
        ) : isToday ? (
          <span className="inline-flex min-h-[24px] items-center justify-end gap-1.5 border border-ink bg-lime px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink">
            <span className="h-2 w-2 rounded-full bg-ink animate-pulse" aria-hidden="true" />
            Closes tonight · 11:59 PM IST
          </span>
        ) : (
          <span className="inline-flex min-h-[24px] items-center justify-end gap-1.5 border border-transparent py-0.5 font-mono text-[11px] uppercase tracking-wider text-forest font-semibold">
            <span className="h-2 w-2 rounded-full bg-emerald" aria-hidden="true" />
            Open · IST
          </span>
        )}
      </div>

      <div
        className="grid grid-cols-4 gap-2 sm:gap-4 font-mono tabular-nums"
        aria-hidden="true"
      >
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
          under1Hour ? "border-paper/20 text-paper/85" : "border-ink/15 text-charcoal"
        }`}
      >
        {isToday
          ? "Closes tonight at 11:59 PM IST"
          : `Closes ${EVENT_CONFIG.dates.deadlineDisplay}`}
      </p>
    </div>
  );
}
