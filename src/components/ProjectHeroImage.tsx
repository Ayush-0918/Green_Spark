"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export interface HeroGalleryImage {
  id: string;
  url: string;
  originalFilename: string;
}

export function ProjectHeroImage({
  slug,
  src,
  alt,
  filename,
  count,
  images,
}: {
  slug: string;
  src: string;
  alt: string;
  filename: string;
  count: number;
  images?: HeroGalleryImage[];
}) {
  const reduced = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const gallery: HeroGalleryImage[] =
    images && images.length > 0
      ? images
      : [{ id: "primary", url: src, originalFilename: filename }];
  const [activeIndex, setActiveIndex] = useState(0);

  const current = gallery[activeIndex] ?? gallery[0];

  function scrollToSlide(nextIdx: number) {
    const el = trackRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(gallery.length - 1, nextIdx));
    el.scrollTo({
      left: clamped * el.clientWidth,
      behavior: reduced ? "auto" : "smooth",
    });
    setActiveIndex(clamped);
  }

  return (
    <div className="border border-ink bg-mint">
      <div className="relative">
        <div
          ref={trackRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            if (el.clientWidth > 0) {
              const idx = Math.round(el.scrollLeft / el.clientWidth);
              if (idx !== activeIndex && idx >= 0 && idx < gallery.length) {
                setActiveIndex(idx);
              }
            }
          }}
          className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth"
          role="region"
          aria-label="Prototype image gallery"
        >
          {gallery.map((item, idx) => (
            <motion.div
              key={item.id}
              layoutId={
                idx === 0 && !reduced ? `project-hero-${slug}` : undefined
              }
              className="relative aspect-[16/10] sm:aspect-[16/9] w-full shrink-0 snap-center overflow-hidden bg-mint"
            >
              <Image
                src={item.url}
                alt={`${alt} — visual ${idx + 1} of ${gallery.length}`}
                fill
                sizes="(max-width: 1024px) 100vw, 960px"
                className="object-contain"
                priority={idx === 0}
              />
            </motion.div>
          ))}
        </div>

        {gallery.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => scrollToSlide(activeIndex - 1)}
              disabled={activeIndex === 0}
              aria-label="Previous prototype image"
              className="absolute left-2 top-1/2 -translate-y-1/2 min-h-[48px] min-w-[48px] inline-flex items-center justify-center border border-ink bg-paper/95 text-ink disabled:opacity-35 shadow-hard-sm"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollToSlide(activeIndex + 1)}
              disabled={activeIndex === gallery.length - 1}
              aria-label="Next prototype image"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[48px] min-w-[48px] inline-flex items-center justify-center border border-ink bg-paper/95 text-ink disabled:opacity-35 shadow-hard-sm"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      <div className="border-t border-ink px-3 sm:px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-charcoal flex flex-wrap items-center justify-between gap-2">
        <span className="truncate max-w-full sm:max-w-[60%]">
          Prototype Visual · {current.originalFilename}
        </span>

        <div className="flex items-center gap-3">
          {gallery.length > 1 && (
            <div className="flex items-center gap-1.5" aria-label="Image slides">
              {gallery.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSlide(idx)}
                  aria-label={`View image ${idx + 1}`}
                  aria-pressed={idx === activeIndex}
                  className={`h-2.5 w-6 border border-ink transition-colors ${
                    idx === activeIndex ? "bg-lime" : "bg-paper"
                  }`}
                />
              ))}
            </div>
          )}

          <span>
            {activeIndex + 1} / {Math.max(count, gallery.length)}
          </span>

          {!current.url.startsWith("#") && (
            <a
              href={current.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[36px] items-center gap-1 border border-ink bg-paper px-2 py-1 text-[10px] font-semibold text-ink hover:bg-lime"
            >
              Full Image
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
