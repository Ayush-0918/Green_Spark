"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Award,
  CalendarClock,
  CheckCircle2,
  Download,
  Leaf,
  Maximize2,
  X,
} from "lucide-react";
import { EVENT_CONFIG } from "@/config/event";

const POSTER_REQUIREMENTS = [
  "Descriptive idea title aligned with an environmental or pollution-control track",
  "Concise innovation summary (strictly within 100 words)",
  "At least one prototype photograph (3D or digital mock-up if physical build is in progress)",
];

export function OfficialPosterSpotlight() {
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    if (!zoomOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setZoomOpen(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [zoomOpen]);

  return (
    <section
      id="pollution-day"
      className="scroll-mt-24 border-b border-ink bg-mint py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-ink pb-6 mb-10">
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-forest">
              02 — NATIONAL POLLUTION CONTROL DAY &amp; OFFICIAL POSTER
            </div>
            <h2 className="mt-2 font-serif text-3xl sm:text-5xl tracking-tight text-forest">
              From commemoration to{" "}
              <em className="italic font-normal">measurable</em> prevention.
            </h2>
          </div>
          <span className="inline-flex w-fit shrink-0 whitespace-nowrap items-center gap-2 border border-ink bg-lime px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
            <Leaf className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            National Pollution Control Day
          </span>
        </div>

        {/* Specimen Card: Official Poster + National Pollution Control Day Brief */}
        <article className="border border-ink bg-paper shadow-hard grid grid-cols-1 lg:grid-cols-12">
          {/* Left column: Framed Official Poster Specimen */}
          <div className="lg:col-span-5 bg-mint/75 border-b lg:border-b-0 lg:border-r border-ink p-4 sm:p-6 flex flex-col justify-between gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-widest text-forest">
              <span>FIG. 02 — OFFICIAL CIRCULAR POSTER</span>
              <span className="border border-ink bg-lime px-2 py-0.5 font-semibold text-ink">
                EXTENDED · 4 DEC
              </span>
            </div>

            <div className="relative p-2 sm:p-3 border border-ink/25 bg-paper">
              {/* Architectural corner registration marks */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1 left-1 h-3 w-3 border-t-2 border-l-2 border-ink"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1 right-1 h-3 w-3 border-t-2 border-r-2 border-ink"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 left-1 h-3 w-3 border-b-2 border-l-2 border-ink"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 right-1 h-3 w-3 border-b-2 border-r-2 border-ink"
              />

              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Inspect full official Green Spark Ideathon poster"
                className="group relative block w-full overflow-hidden border border-ink bg-paper text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest"
              >
                <div className="relative aspect-[3/4] w-full">
                  <Image
                    src="/images/green-spark-official-poster.jpg"
                    alt="Official Green Spark Ideathon National Pollution Control Day poster by IIC and CT Institute of Technology showing submission dates 3 to 4 December 2026 until 11:59 PM"
                    fill
                    sizes="(max-width: 1024px) 100vw, 440px"
                    quality={95}
                    className="object-contain transition-transform duration-300 group-hover:scale-[1.015]"
                  />
                </div>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 border border-ink bg-paper px-3 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink hover:bg-sage/50 transition-colors"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                Enlarge Poster
              </button>
              <a
                href="/images/green-spark-official-poster.jpg"
                download="Green-Spark-2026-Official-Poster.jpg"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 border border-ink bg-paper px-3 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink hover:bg-lime transition-colors"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Save Circular
              </a>
            </div>
          </div>

          {/* Right column: National Pollution Control Day Narrative & Highlights */}
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div className="inline-flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-forest">
                <span className="border border-ink bg-mint px-2.5 py-1 font-semibold text-ink">
                  IIC · CT INSTITUTE OF TECHNOLOGY
                </span>
                <span>TURN YOUR IDEAS INTO IMPACT</span>
              </div>

              <h3 className="font-serif text-2xl sm:text-4xl tracking-tight text-ink leading-[1.12]">
                &ldquo;Don&apos;t just talk about change —{" "}
                <em className="italic font-normal text-forest hero-highlighter">
                  be the change.
                </em>
                &rdquo;
              </h3>

              <div className="space-y-3 text-sm sm:text-base text-charcoal leading-relaxed">
                <p>
                  Observed across India in memory of the tragedy that made industrial
                  safety and ecological stewardship non-negotiable,{" "}
                  <strong className="font-semibold text-ink">
                    National Pollution Control Day
                  </strong>{" "}
                  challenges every engineering and academic campus to move from awareness
                  to practical mitigation.
                </p>
                <p>
                  Through{" "}
                  <strong className="font-semibold text-ink">
                    GREEN SPARK IDEATHON 2026
                  </strong>
                  , the Institution&apos;s Innovation Council (IIC) at CT Institute of
                  Technology invites individual innovators to design workable solutions
                  across air, water, soil, noise, and waste reduction—building a
                  cleaner, greener, and healthier tomorrow.
                </p>
              </div>

              {/* Extended schedule + rewards highlight strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 border border-ink bg-mint">
                <div className="p-4 border-b sm:border-b-0 sm:border-r border-ink space-y-1">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-forest">
                    <span>Submission Window</span>
                    <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                  <div className="font-serif text-lg font-medium text-ink">
                    {EVENT_CONFIG.dates.eventDateDisplay}
                  </div>
                  <div className="font-mono text-[11px] text-charcoal">
                    Extended 2-day window
                  </div>
                </div>

                <div className="p-4 border-b sm:border-b-0 sm:border-r border-ink space-y-1 bg-lime/25">
                  <div className="font-mono text-[10px] uppercase tracking-widest text-forest">
                    Final Deadline
                  </div>
                  <div className="font-serif text-lg font-medium text-ink">
                    11:59 PM IST
                  </div>
                  <div className="font-mono text-[11px] text-charcoal">
                    4th December 2026 night
                  </div>
                </div>

                <div className="p-4 space-y-1">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-forest">
                    <span>Perks &amp; Rewards</span>
                    <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                  <div className="font-serif text-lg font-medium text-ink">
                    Goodies &amp; Certs
                  </div>
                  <div className="font-mono text-[11px] text-charcoal">
                    E-certificates for all
                  </div>
                </div>
              </div>

              {/* What to submit checklist */}
              <div className="border-t border-ink/20 pt-4 space-y-2.5">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-widest text-forest">
                  What You Need to Submit
                </div>
                <ul className="space-y-2">
                  {POSTER_REQUIREMENTS.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-charcoal"
                    >
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-emerald mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-2 border-t border-ink/15">
              <Link
                href="/submit"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 border border-ink bg-lime px-6 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
              >
                Submit Before 4 Dec, 11:59 PM
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
              <Link
                href="/guidelines"
                className="inline-flex min-h-[48px] items-center justify-center border border-ink bg-paper px-5 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-ink hover:bg-sage/40 transition-colors"
              >
                Read Participation Guidelines
              </Link>
            </div>
          </div>
        </article>
      </div>

      {/* Accessible Fullscreen Poster Lightbox */}
      {zoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Official Green Spark Ideathon Poster"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/85 p-4 sm:p-6"
          onClick={() => setZoomOpen(false)}
        >
          <div
            className="relative w-full max-w-2xl border border-ink bg-paper p-3 sm:p-4 shadow-hard"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-ink/20 pb-2.5 mb-3">
              <span className="font-mono text-xs uppercase tracking-widest text-forest font-semibold">
                GREEN SPARK 2026 — OFFICIAL CIRCULAR POSTER
              </span>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                aria-label="Close poster preview"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-ink bg-paper text-ink hover:bg-lime"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="relative aspect-[3/4] max-h-[78dvh] w-full mx-auto bg-mint border border-ink/30">
              <Image
                src="/images/green-spark-official-poster.jpg"
                alt="Official Green Spark Ideathon National Pollution Control Day poster fullscreen preview"
                fill
                sizes="(max-width: 768px) 95vw, 640px"
                quality={95}
                className="object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
