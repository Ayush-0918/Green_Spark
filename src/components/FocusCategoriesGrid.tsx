"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { EVENT_CONFIG, type EnvironmentalCategory } from "@/config/event";
import { CategoryLineIcon } from "@/components/CategoryIcons";
import { EASE_EDITORIAL } from "@/components/Motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const CATEGORY_NOTES: Record<EnvironmentalCategory, string> = {
  "Air Pollution":
    "Particulate capture, emission monitoring, clean-air filtration, and urban airshed mitigation.",
  "Water Pollution":
    "Greywater biofiltration, industrial effluent remediation, watershed sensing, and conservation.",
  "Soil Pollution":
    "Bioremediation, microplastic and heavy-metal recovery, and regenerative topsoil restoration.",
  "Noise Pollution":
    "Acoustic dampening materials, urban soundscape mapping, and low-noise mechanical design.",
  "Green Electronics and E-Waste":
    "Modular repairable hardware, circular PCB recovery, and low-power environmental instrumentation.",
  "Renewable Energy":
    "Decentralized solar, micro-hydro, biomass conversion, and thermal or kinetic energy storage.",
  "Waste Management":
    "Source segregation, organic composting, upcycled composites, and zero-landfill workflows.",
  "Sustainable Agriculture":
    "Stubble-burning alternatives, precision irrigation, bio-fertilizers, and post-harvest cooling.",
  "Climate and Environmental Innovation":
    "Carbon drawdown, urban heat-island cooling, climate resilience, and ecological forecasting.",
  "Other Environmental Solutions":
    "Cross-disciplinary environmental technologies and local campus or community sustainability models.",
};

// Exact 12-column row sums: [5,4,3], [4,4,4], [5,7], [6,6] = 10 cards with zero orphan cells
const DESKTOP_SPANS = [
  "lg:col-span-5",
  "lg:col-span-4",
  "lg:col-span-3",
  "lg:col-span-4",
  "lg:col-span-4",
  "lg:col-span-4",
  "lg:col-span-5",
  "lg:col-span-7",
  "lg:col-span-6",
  "lg:col-span-6",
];

// Two inverted dark cards for deliberate visual rhythm
const INVERTED_INDICES = new Set([4, 8]);

export function FocusCategoriesGrid() {
  const reduced = useReducedMotion();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
      {EVENT_CONFIG.categories.map((cat, idx) => {
        const inverted = INVERTED_INDICES.has(idx);
        const spanClass = DESKTOP_SPANS[idx] ?? "lg:col-span-4";
        const num = String(idx + 1).padStart(2, "0");

        return (
          <motion.div
            key={cat}
            initial={reduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{
              duration: 0.48,
              delay: reduced ? 0 : (idx % 3) * 0.06,
              ease: EASE_EDITORIAL,
            }}
            className={`${spanClass} flex`}
          >
            <Link
              href={`/showcase?category=${encodeURIComponent(cat)}`}
              className={`group relative w-full border p-6 flex flex-col justify-between gap-6 transition-all duration-200 overflow-hidden ${
                inverted
                  ? idx === 4
                    ? "border-ink bg-forest text-paper hover:shadow-hard focus-visible:shadow-hard"
                    : "border-ink bg-ink text-paper hover:shadow-hard focus-visible:shadow-hard"
                  : "border-ink/30 bg-paper text-ink hover:border-ink hover:bg-mint hover:shadow-hard focus-visible:border-ink focus-visible:bg-mint focus-visible:shadow-hard"
              }`}
            >
              {/* Top row: custom 1.5px line icon + TRACK XX + big ghost numeral */}
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-2">
                  <CategoryLineIcon category={cat} inverted={inverted} />
                  <div
                    className={`font-mono text-[10px] uppercase tracking-widest ${
                      inverted ? "text-lime" : "text-forest"
                    }`}
                  >
                    TRACK {num}
                  </div>
                </div>

                <span
                  aria-hidden="true"
                  className={`font-serif text-4xl sm:text-5xl leading-none tracking-tight select-none ${
                    inverted ? "text-paper/18" : "text-ink/12"
                  }`}
                >
                  {num}
                </span>
              </div>

              {/* Bottom row: serif title + description + arrow */}
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <h3
                    className={`font-serif text-xl sm:text-2xl leading-snug ${
                      inverted ? "text-paper" : "text-ink"
                    }`}
                  >
                    {cat}
                  </h3>
                  <ArrowUpRight
                    className={`h-4 w-4 shrink-0 mt-1 transition-transform duration-200 group-hover:rotate-45 group-focus-visible:rotate-45 ${
                      inverted ? "text-lime" : "text-forest"
                    }`}
                    aria-hidden="true"
                  />
                </div>
                <p
                  className={`text-sm leading-relaxed ${
                    inverted ? "text-paper/80" : "text-charcoal"
                  }`}
                >
                  {CATEGORY_NOTES[cat]}
                </p>
              </div>

              {/* Wiping lime bottom hairline */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 right-0 h-[3px] bg-lime origin-left scale-x-0 transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
              />
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}
