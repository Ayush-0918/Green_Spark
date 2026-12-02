import { Suspense } from "react";
import { EVENT_CONFIG } from "@/config/event";
import { BrandLogos } from "@/components/BrandLogos";
import { LeafVenationIllustration } from "@/components/BotanicalArt";
import { InAppBrowserBanner } from "@/components/InAppBrowserBanner";
import { SubmitFormClient } from "@/components/SubmitFormClient";

export default function SubmitPage() {
  return (
    <div className="bg-paper min-h-screen">
      <InAppBrowserBanner />
      {/* Editorial Hero rendered as static SSR HTML for instant LCP & zero CLS */}
      <section className="relative border-b border-ink bg-mint/60 bg-topo-pattern overflow-hidden">
        <LeafVenationIllustration caption={null} className="pointer-events-none hidden md:block w-40 h-40 absolute -right-6 -bottom-6 opacity-40" />
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="min-w-0 space-y-2">
            <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-widest text-forest">
              <span className="border border-ink bg-paper px-2 py-0.5 font-semibold">
                04
              </span>
              <span>{EVENT_CONFIG.name} · INDIVIDUAL SUBMISSION</span>
            </div>
            <h1 className="font-serif text-[clamp(2.25rem,5vw,3.75rem)] leading-[0.98] tracking-[-0.03em] text-forest">
              Submit Your <em className="italic font-normal">Innovation</em>
            </h1>
            <p className="text-sm sm:text-base text-charcoal max-w-xl">
              Deadline: {EVENT_CONFIG.dates.deadlineDisplay}. Text fields autosave
              locally; attached files are not stored in browser storage.
            </p>
          </div>
          <div className="shrink-0 self-start lg:self-end">
            <BrandLogos compact />
          </div>
        </div>
      </section>

      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12 min-h-[1000px]" />
        }
      >
        <SubmitFormClient />
      </Suspense>
    </div>
  );
}
