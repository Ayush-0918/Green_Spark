"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Compass, FileCheck2, Send, Award } from "lucide-react";
import { EVENT_CONFIG } from "@/config/event";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { EASE_EDITORIAL } from "@/components/Motion";

const STEPS = [
  {
    num: "01",
    title: "Select a Focus Area",
    detail:
      "Frame an environmental problem within one of the ten official categories. Participation is individual and open to all.",
    Icon: Compass,
  },
  {
    num: "02",
    title: "Document Your Innovation",
    detail:
      "Prepare a concise 100-word summary, problem statement, proposed solution, expected impact, and at least one prototype visual.",
    Icon: FileCheck2,
  },
  {
    num: "03",
    title: "Submit Before Deadline",
    detail: `Upload your materials and receive a unique reference code before ${EVENT_CONFIG.dates.deadlineDisplay}.`,
    Icon: Send,
  },
  {
    num: "04",
    title: "Evaluation & Showcase",
    detail:
      "Submissions are reviewed by the judging panel across four weighted criteria (100 points total). Consented entries appear in the public showcase.",
    Icon: Award,
  },
] as const;

export function ParticipationTimeline() {
  const containerRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 75%", "end 60%"],
  });

  const lineScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <div ref={containerRef} className="relative pl-6 sm:pl-8">
      {/* Background hairline track */}
      <div
        aria-hidden="true"
        className="absolute left-2 sm:left-2.5 top-2 bottom-2 w-[2px] bg-ink/15"
      />
      {/* Lime progress fill driven by scroll */}
      <motion.div
        aria-hidden="true"
        style={
          reduced
            ? { scaleY: 1 }
            : { scaleY: lineScale, transformOrigin: "50% 0%" }
        }
        className="absolute left-2 sm:left-2.5 top-2 bottom-2 w-[2px] bg-lime"
      />

      <div className="divide-y divide-ink border-y border-ink">
        {STEPS.map((step, idx) => {
          const Icon = step.Icon;
          return (
            <motion.div
              key={step.num}
              initial={reduced ? false : { opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{
                duration: 0.45,
                delay: reduced ? 0 : idx * 0.06,
                ease: EASE_EDITORIAL,
              }}
              className="relative py-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-baseline"
            >
              {/* Step marker dot on vertical rail */}
              <span
                aria-hidden="true"
                className="absolute -left-[22px] sm:-left-[27px] top-8 h-3 w-3 border border-ink bg-paper"
              />

              <div className="sm:col-span-2 flex items-center gap-2.5 font-mono text-2xl font-semibold text-forest">
                <Icon className="h-4 w-4 text-emerald shrink-0" aria-hidden="true" />
                <span>{step.num}</span>
              </div>
              <div className="sm:col-span-4 font-serif text-xl text-ink">
                {step.title}
              </div>
              <div className="sm:col-span-6 text-sm sm:text-base text-charcoal leading-relaxed">
                {step.detail}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
