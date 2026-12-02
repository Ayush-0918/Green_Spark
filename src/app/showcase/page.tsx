import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { EVENT_CONFIG } from "@/config/event";
import { ShowcaseClient } from "@/components/ShowcaseClient";
import { LeafVenationIllustration } from "@/components/BotanicalArt";

export default function ShowcasePage() {
  return (
    <div className="bg-paper min-h-screen">
      {/* Page Hero with topographic contour pattern, oversized serif, outlined numeral & bleeding botanical line art */}
      <section className="relative border-b border-ink bg-mint/60 bg-topo-pattern overflow-hidden">
        <LeafVenationIllustration caption={null} className="pointer-events-none hidden md:block w-44 h-44 absolute -right-8 -bottom-8 opacity-45" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16 relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="flex items-center gap-3 font-mono text-xs uppercase tracking-widest text-forest">
                <span className="border border-ink bg-paper px-2 py-0.5 font-semibold">
                  02
                </span>
                <span>{EVENT_CONFIG.name} · PUBLIC SPECIMEN ARCHIVE</span>
              </div>
              <h1 className="font-serif text-[clamp(2.5rem,5.5vw,4.5rem)] leading-[0.98] tracking-[-0.03em] text-forest">
                Innovation <em className="italic font-normal">Showcase</em>
              </h1>
              <p className="text-sm sm:text-base text-charcoal leading-relaxed">
                Approved environmental innovations where participants opted in
                to public showcase visibility. Contact PII is never exposed.
              </p>
            </div>

            <Link
              href="/submit"
              className="inline-flex min-h-[44px] items-center gap-2 border border-ink bg-lime px-5 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm shrink-0 self-start md:self-end transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
            >
              Submit Yours
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <Suspense
          fallback={
            <div className="border border-ink bg-mint p-8 font-mono text-xs uppercase tracking-widest text-forest">
              Loading archive controls...
            </div>
          }
        >
          <ShowcaseClient />
        </Suspense>
      </div>
    </div>
  );
}
