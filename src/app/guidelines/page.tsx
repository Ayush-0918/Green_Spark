import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { EVENT_CONFIG } from "@/config/event";
import { RootSystemIllustration } from "@/components/BotanicalArt";

export default function GuidelinesPage() {
  return (
    <div className="bg-paper min-h-dvh-screen">
      {/* Editorial Hero with topographic contour & bleeding botanical root illustration */}
      <section className="relative border-b border-ink bg-mint/60 bg-topo-pattern overflow-hidden">
        <RootSystemIllustration caption={null} className="pointer-events-none hidden md:block w-44 h-44 absolute -right-6 -bottom-8 opacity-40" />
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 sm:py-16 relative z-10 space-y-3">
          <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-widest text-forest">
            <span className="border border-ink bg-paper px-2 py-0.5 font-semibold">
              03
            </span>
            <span>{EVENT_CONFIG.name} · OFFICIAL BRIEF</span>
          </div>
          <h1 className="font-serif text-[clamp(2rem,6vw,4.5rem)] leading-[1.02] tracking-[-0.03em] text-forest">
            Participation <em className="italic font-normal">Guidelines</em>
          </h1>
          <p className="text-sm sm:text-base text-charcoal max-w-2xl">
            Organized by {EVENT_CONFIG.organizer.full}.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
        <section className="space-y-4">
          <h2 className="font-serif text-2xl sm:text-3xl text-ink">
            01 — Eligibility &amp; Format
          </h2>
          <ul className="list-disc pl-5 space-y-2 text-charcoal leading-relaxed max-w-[65ch]">
            <li>Format: {EVENT_CONFIG.participation.format}.</li>
            <li>Event Date: {EVENT_CONFIG.dates.eventDateDisplay}.</li>
            <li>Submission Deadline: {EVENT_CONFIG.dates.deadlineDisplay}.</li>
            <li>
              All submissions must be original work addressing one of the ten
              designated environmental tracks.
            </li>
          </ul>
        </section>

        <section className="space-y-4 border-t border-ink/20 pt-10">
          <h2 className="font-serif text-2xl sm:text-3xl text-ink">
            02 — Submission Requirements &amp; File Limits
          </h2>
          <div className="border border-ink bg-mint divide-y divide-ink/20 text-sm">
            <div className="p-4 flex flex-col sm:flex-row sm:justify-between gap-2">
              <span className="font-mono uppercase text-xs text-charcoal">
                Summary Length
              </span>
              <span className="font-medium text-ink">
                Maximum {EVENT_CONFIG.limits.descriptionMaxWords} words
              </span>
            </div>
            <div className="p-4 flex flex-col sm:flex-row sm:justify-between gap-2">
              <span className="font-mono uppercase text-xs text-charcoal">
                Prototype Images (Required)
              </span>
              <span className="font-medium text-ink">
                1–{EVENT_CONFIG.limits.maxImages} images (JPEG/PNG/WebP, max 5
                MB each)
              </span>
            </div>
            <div className="p-4 flex flex-col sm:flex-row sm:justify-between gap-2">
              <span className="font-mono uppercase text-xs text-charcoal">
                PDF Brief (Optional)
              </span>
              <span className="font-medium text-ink">
                1 PDF file, max 10 MB
              </span>
            </div>
            <div className="p-4 flex flex-col sm:flex-row sm:justify-between gap-2">
              <span className="font-mono uppercase text-xs text-charcoal">
                Presentation Deck (Optional)
              </span>
              <span className="font-medium text-ink">
                1 PPT or PPTX file, max 15 MB
              </span>
            </div>
            <div className="p-4 flex flex-col sm:flex-row sm:justify-between gap-2">
              <span className="font-mono uppercase text-xs text-charcoal">
                Total Upload Cap
              </span>
              <span className="font-medium text-ink">30 MB per submission</span>
            </div>
          </div>
        </section>
      </div>

      {/* Strong dark ink/forest contrast band for rhythm */}
      <section className="border-y border-ink bg-ink text-paper py-14 sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-paper/20 pb-5">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-lime">
                03 — EVALUATION WEIGHTS
              </div>
              <h2 className="mt-1 font-serif text-3xl text-paper">
                Judging Rubric (100 Points)
              </h2>
            </div>
            <span className="font-mono text-xs uppercase tracking-wider text-paper/70">
              Panel: {EVENT_CONFIG.judges.panelStatus}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {EVENT_CONFIG.judgingCriteria.map((c) => (
              <div key={c.id} className="border border-paper/25 bg-forest/40 p-5">
                <div className="flex justify-between font-mono text-xs text-lime">
                  <span>CRITERION</span>
                  <span>{c.maxPoints} PTS</span>
                </div>
                <h3 className="mt-1 font-serif text-xl text-paper">{c.label}</h3>
                <p className="mt-1.5 text-sm text-paper/80 leading-relaxed">
                  {c.description}
                </p>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <Link
              href="/submit"
              className="inline-flex w-full sm:w-auto justify-center min-h-[48px] items-center gap-2 border border-paper bg-lime px-6 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
            >
              Proceed to Submission
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
