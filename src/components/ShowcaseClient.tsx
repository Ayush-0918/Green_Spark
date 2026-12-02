"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutGrid,
  List,
  Presentation,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { EVENT_CONFIG, type EnvironmentalCategory } from "@/config/event";
import { liveShowcaseService } from "@/services/live";
import type { ShowcaseProject } from "@/services/types";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { EASE_EDITORIAL } from "@/components/Motion";
import { RootSystemIllustration } from "@/components/BotanicalArt";

/**
 * Designed seedling specimen plate rendered only in the true empty-archive state.
 */
function EmptyArchiveSpecimen({ reduced }: { reduced: boolean }) {
  return (
    <figure
      className="relative mx-auto w-full max-w-[230px] border border-ink/30 bg-paper p-4"
      aria-hidden="true"
    >
      <span className="pointer-events-none absolute top-1.5 left-1.5 h-3 w-3 border-t border-l border-ink" />
      <span className="pointer-events-none absolute top-1.5 right-1.5 h-3 w-3 border-t border-r border-ink" />
      <span className="pointer-events-none absolute bottom-1.5 left-1.5 h-3 w-3 border-b border-l border-ink" />
      <span className="pointer-events-none absolute bottom-1.5 right-1.5 h-3 w-3 border-b border-r border-ink" />

      <motion.svg
        viewBox="0 0 180 130"
        fill="none"
        className="w-full h-auto block"
        animate={reduced ? undefined : { y: [0, -3, 0] }}
        transition={reduced ? undefined : { duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
      >
        <ellipse cx="90" cy="108" rx="54" ry="8" fill="#DDEBDD" fillOpacity="0.65" />
        <path
          d="M36 106 Q90 95 144 106"
          stroke="#123D2B"
          strokeOpacity="0.45"
          strokeWidth="1.3"
        />
        {/* Gentle roots */}
        <path d="M90 102 C85 110, 78 116, 72 120" stroke="#123D2B" strokeOpacity="0.5" strokeWidth="1" />
        <path d="M90 102 C95 110, 102 115, 108 119" stroke="#123D2B" strokeOpacity="0.5" strokeWidth="1" />
        <path d="M90 102 L90 121" stroke="#0A1F15" strokeOpacity="0.65" strokeWidth="1.2" />

        {/* Swaying seedling stem + twin botanical leaves */}
        <motion.g
          animate={reduced ? undefined : { rotate: [0, 2.2, -1.2, 0] }}
          transition={reduced ? undefined : { duration: 6.2, repeat: Infinity, ease: "easeInOut" }}
          style={{ originX: "90px", originY: "102px" }}
        >
          <path d="M90 102 C89 82, 89 62, 91 44" stroke="#0A1F15" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M90 74 C76 58, 56 56, 46 66 C56 80, 74 82, 90 74 Z"
            fill="#DDEBDD"
            stroke="#0A1F15"
            strokeWidth="1.4"
          />
          <path d="M90 74 Q70 67 52 67" stroke="#0A1F15" strokeWidth="1" />
          <path
            d="M91 62 C104 42, 126 38, 136 48 C126 64, 106 68, 91 62 Z"
            fill="#C5E86C"
            stroke="#0A1F15"
            strokeWidth="1.4"
          />
          <path d="M91 62 Q112 52 130 49" stroke="#0A1F15" strokeWidth="1" />
          <circle cx="91" cy="40" r="4.5" fill="#C5E86C" stroke="#0A1F15" strokeWidth="1.3" />
        </motion.g>
      </motion.svg>

      <figcaption className="mt-2 pt-1.5 border-t border-ink/20 font-mono text-[10px] uppercase tracking-widest text-charcoal text-center">
        FIG. — AWAITING SPECIMENS
      </figcaption>
    </figure>
  );
}

/**
 * Computes deterministic 12-column spans so every row sums to 12
 * for any item count (1, 2, 3, 5, 7, 12, etc.) with zero orphan cells.
 */
function buildRowSpans(total: number): number[] {
  if (total <= 0) return [];
  if (total === 1) return [12];
  if (total === 2) return [7, 5];
  if (total === 3) return [7, 5, 12];

  const spans: number[] = [];
  let remaining = total;
  let step = 0;

  while (remaining > 0) {
    if (remaining === 1) {
      spans.push(12);
      remaining -= 1;
    } else if (remaining === 2) {
      spans.push(step % 2 === 0 ? 7 : 5, step % 2 === 0 ? 5 : 7);
      remaining -= 2;
    } else if (remaining === 4) {
      spans.push(7, 5, 5, 7);
      remaining -= 4;
    } else if (step % 2 === 0) {
      spans.push(7, 5);
      remaining -= 2;
    } else {
      spans.push(4, 4, 4);
      remaining -= 3;
    }
    step += 1;
  }

  return spans;
}

export function ShowcaseClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reduced = useReducedMotion();

  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const [category, setCategory] = useState<EnvironmentalCategory | "All">(
    () => (searchParams.get("category") as EnvironmentalCategory | "All") ?? "All"
  );
  const [sort, setSort] = useState<"latest" | "featured">(() =>
    searchParams.get("sort") === "featured" ? "featured" : "latest"
  );
  const [view, setView] = useState<"grid" | "index">(() =>
    searchParams.get("view") === "index" ? "index" : "grid"
  );

  const [allItems, setAllItems] = useState<ShowcaseProject[]>([]);
  const [items, setItems] = useState<ShowcaseProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [submissionsClosed, setSubmissionsClosed] = useState(false);
  const [stuck, setStuck] = useState(false);
  const [visibleCount, setVisibleCount] = useState(6);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const chipScrollerRef = useRef<HTMLDivElement>(null);
  const mobileSheetCloseRef = useRef<HTMLButtonElement>(null);

  // Sync URL query params for back/forward & sharing
  useEffect(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (category !== "All") params.set("category", category);
    if (sort !== "latest") params.set("sort", sort);
    if (view !== "grid") params.set("view", view);
    const qs = params.toString();
    router.replace(qs ? `/showcase?${qs}` : "/showcase", { scroll: false });
  }, [search, category, sort, view, router]);

  // Press "/" to focus search
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;
      if (e.key === "/" && !isInput) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Sticky sentinel shadow detection
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      ([entry]) => setStuck(!entry.isIntersecting),
      { threshold: 0 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Close mobile filters sheet on Escape and lock background scroll
  useEffect(() => {
    if (!mobileFiltersOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    mobileSheetCloseRef.current?.focus();

    function onEsc(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileFiltersOpen(false);
      }
    }
    window.addEventListener("keydown", onEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onEsc);
    };
  }, [mobileFiltersOpen]);

  // Auto-scroll active category chip into view & check server deadline status
  useEffect(() => {
    const container = chipScrollerRef.current;
    const activeTab = container?.querySelector<HTMLElement>('[aria-selected="true"]');
    activeTab?.scrollIntoView({
      block: "nearest",
      inline: "center",
      behavior: reduced ? "auto" : "smooth",
    });
  }, [category, reduced]);

  useEffect(() => {
    let active = true;
    const deadlineMs = new Date(EVENT_CONFIG.dates.deadlineISO).getTime();
    fetch("/api/time", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { nowMs?: number } | null) => {
        if (!active) return;
        const now = typeof d?.nowMs === "number" ? d.nowMs : Date.now();
        if (!Number.isNaN(deadlineMs) && now >= deadlineMs) {
          setSubmissionsClosed(true);
        }
      })
      .catch(() => {
        if (active && !Number.isNaN(deadlineMs) && Date.now() >= deadlineMs) {
          setSubmissionsClosed(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  // Fetch all & filtered items
  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [allRes, filteredRes] = await Promise.all([
          liveShowcaseService.list({ category: "All", page: 1, pageSize: 100 }),
          liveShowcaseService.list({ search, category, sort, page: 1, pageSize: 100 }),
        ]);
        if (!active) return;
        setAllItems(allRes.items);
        setItems(filteredRes.items);
        setError(null);
      } catch {
        if (!active) return;
        setError("Unable to load showcase entries right now.");
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [search, category, sort, retryTick]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of allItems) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    }
    return counts;
  }, [allItems]);

  const suggestedCategories = useMemo(
    () =>
      Array.from(categoryCounts.entries())
        .filter(([cat, count]) => count > 0 && cat !== category)
        .slice(0, 3),
    [categoryCounts, category]
  );

  const totalAvailable = allItems.length;
  const hasActiveFilters =
    search.trim().length > 0 || category !== "All" || sort !== "latest";
  const visibleItems = useMemo(
    () => items.slice(0, visibleCount),
    [items, visibleCount]
  );
  const spans = useMemo(() => buildRowSpans(visibleItems.length), [visibleItems.length]);
  const hasSamples = visibleItems.some((p) => p.isSample);
  const activeFilterCount =
    (category !== "All" ? 1 : 0) + (sort !== "latest" ? 1 : 0);

  function resetFilters() {
    setSearch("");
    setCategory("All");
    setSort("latest");
    setVisibleCount(6);
  }

  function scrollChipsBy(delta: number) {
    chipScrollerRef.current?.scrollBy({
      left: delta,
      behavior: reduced ? "auto" : "smooth",
    });
  }

  return (
    <div className="space-y-8">
      {/* Sticky sentinel */}
      <div ref={sentinelRef} className="h-px w-full" aria-hidden="true" />

      {/* Designed Control Strip (sticky on scroll) */}
      <div
        className={`sticky top-[68px] sm:top-[78px] z-30 border border-ink bg-paper/98 transition-shadow ${
          stuck ? "shadow-hard-sm" : ""
        }`}
      >
        {/* Row 1: Scrollable category chips with fade cue + desktop scroll arrows */}
        <div className="relative border-b border-ink/20 flex items-center">
          <button
            type="button"
            onClick={() => scrollChipsBy(-220)}
            aria-label="Scroll categories left"
            className="hidden md:inline-flex shrink-0 min-h-[44px] min-w-[36px] items-center justify-center border-r border-ink/15 bg-paper text-charcoal hover:bg-mint hover:text-ink"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <div
            ref={chipScrollerRef}
            className="flex-1 min-w-0 px-3 sm:px-4 py-2 overflow-x-auto snap-x snap-mandatory scroll-smooth"
          >
            <div
              role="tablist"
              aria-label="Filter by environmental category"
              className="flex items-center gap-1.5 w-max pr-8"
            >
              {(["All", ...EVENT_CONFIG.categories] as const).map((cat) => {
                const active = category === cat;
                const count =
                  cat === "All"
                    ? totalAvailable
                    : categoryCounts.get(cat) ?? 0;
                const showCount = totalAvailable > 0 && (cat === "All" || count > 0);

                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setCategory(cat);
                      setVisibleCount(6);
                    }}
                    className={`relative snap-start min-h-[44px] px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors whitespace-nowrap flex items-center gap-2 border ${
                      active
                        ? "border-ink text-ink font-semibold"
                        : "border-transparent text-charcoal hover:border-ink/30 hover:text-ink"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId={reduced ? undefined : "active-category-chip"}
                        transition={{ duration: 0.28, ease: EASE_EDITORIAL }}
                        className="absolute inset-0 bg-lime -z-10"
                      />
                    )}
                    <span>{cat}</span>
                    {showCount && (
                      <span className="text-[10px] opacity-75 tabular-nums">
                        ({count})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 md:right-[36px] top-0 bottom-0 w-10 bg-gradient-to-l from-paper via-paper/75 to-transparent"
          />

          <button
            type="button"
            onClick={() => scrollChipsBy(220)}
            aria-label="Scroll categories right"
            className="hidden md:inline-flex shrink-0 min-h-[44px] min-w-[36px] items-center justify-center border-l border-ink/15 bg-paper text-charcoal hover:bg-mint hover:text-ink"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Row 2: Search + Mobile Filters Sheet button + Desktop Sort/View (hidden when empty archive) */}
        <div className="px-3 sm:px-4 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 bg-mint/70">
          <div className="flex items-stretch gap-2 flex-1 max-w-xl">
            <div className="relative flex-1 min-w-0">
              <label htmlFor="showcase-search" className="sr-only">
                Search innovations
              </label>
              <Search
                className="h-4 w-4 text-charcoal absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                id="showcase-search"
                type="search"
                enterKeyHint="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setVisibleCount(6);
                }}
                placeholder="Search title, summary, or track..."
                className="w-full min-h-[48px] border border-ink bg-paper pl-10 pr-12 py-2.5 text-base sm:text-sm text-ink"
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center font-mono text-[10px] uppercase border border-ink/30 bg-mint text-ink"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <kbd
                  aria-hidden="true"
                  className="hidden sm:inline-flex absolute right-2.5 top-1/2 -translate-y-1/2 border border-ink/30 bg-mint px-1.5 py-0.5 font-mono text-[10px] text-charcoal"
                >
                  /
                </kbd>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="md:hidden shrink-0 min-h-[48px] px-3.5 border border-ink bg-paper font-mono text-xs font-semibold uppercase tracking-wider text-ink inline-flex items-center gap-2"
              aria-expanded={mobileFiltersOpen}
              aria-label="Open filters and sort options"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="border border-ink bg-lime px-1.5 py-0.5 text-[10px] leading-none">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between md:justify-end gap-3">
            <span
              className="font-mono text-xs uppercase tracking-wider text-charcoal tabular-nums"
              aria-live="polite"
            >
              {totalAvailable === 0 ? (
                "No projects published yet"
              ) : (
                <>
                  Showing <strong className="text-ink">{visibleItems.length}</strong>{" "}
                  of <strong className="text-ink">{items.length}</strong>
                  {items.length !== totalAvailable ? ` (${totalAvailable} total)` : ""}
                </>
              )}
            </span>

            {totalAvailable > 0 && (
              <>
                <label htmlFor="showcase-sort" className="sr-only">
                  Sort order
                </label>
                <select
                  id="showcase-sort"
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value as "latest" | "featured");
                    setVisibleCount(6);
                  }}
                  className="hidden md:block min-h-[48px] border border-ink bg-paper px-3 py-2 font-mono text-xs uppercase tracking-wider text-ink"
                >
                  <option value="latest">Latest</option>
                  <option value="featured">Featured</option>
                </select>

                <div
                  className="hidden md:inline-flex border border-ink bg-paper"
                  role="group"
                  aria-label="Showcase layout mode"
                >
                  <button
                    type="button"
                    onClick={() => setView("grid")}
                    aria-pressed={view === "grid"}
                    className={`min-h-[48px] px-3 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider border-r border-ink transition-colors ${
                      view === "grid"
                        ? "bg-ink text-paper"
                        : "bg-paper text-ink hover:bg-mint"
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Grid</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setView("index")}
                    aria-pressed={view === "index"}
                    className={`min-h-[48px] px-3 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider transition-colors ${
                      view === "index"
                        ? "bg-ink text-paper"
                        : "bg-paper text-ink hover:bg-mint"
                    }`}
                  >
                    <List className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Index</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Bottom Sheet for Track Filter, Sort, & View */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex items-end bg-ink/50"
          role="dialog"
          aria-modal="true"
          aria-label="Filter and sort showcase"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileFiltersOpen(false);
          }}
        >
          <div
            className="w-full max-h-[85dvh] overflow-y-auto overscroll-contain-sheet border-t border-ink bg-paper p-5 space-y-5"
            style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))" }}
          >
            <div className="flex items-center justify-between border-b border-ink pb-3">
              <span className="font-mono text-xs font-semibold uppercase tracking-widest text-forest">
                Filters &amp; View
              </span>
              <button
                ref={mobileSheetCloseRef}
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="min-h-[48px] min-w-[48px] inline-flex items-center justify-center border border-ink bg-mint text-ink"
                aria-label="Close filters"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {totalAvailable > 0 && (
              <>
                <div className="space-y-2">
                  <label
                    htmlFor="mobile-sort-select"
                    className="block font-mono text-xs uppercase tracking-wider text-ink"
                  >
                    Sort Order
                  </label>
                  <select
                    id="mobile-sort-select"
                    value={sort}
                    onChange={(e) => {
                      setSort(e.target.value as "latest" | "featured");
                      setVisibleCount(6);
                    }}
                    className="w-full min-h-[48px] border border-ink bg-paper px-3 py-2 text-base text-ink"
                  >
                    <option value="latest">Latest First</option>
                    <option value="featured">Featured First</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <span className="block font-mono text-xs uppercase tracking-wider text-ink">
                    Layout Mode
                  </span>
                  <div className="grid grid-cols-2 border border-ink bg-paper">
                    <button
                      type="button"
                      onClick={() => setView("grid")}
                      aria-pressed={view === "grid"}
                      className={`min-h-[48px] px-3 inline-flex items-center justify-center gap-2 font-mono text-xs uppercase border-r border-ink ${
                        view === "grid" ? "bg-ink text-paper" : "bg-paper text-ink"
                      }`}
                    >
                      <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                      Grid Cards
                    </button>
                    <button
                      type="button"
                      onClick={() => setView("index")}
                      aria-pressed={view === "index"}
                      className={`min-h-[48px] px-3 inline-flex items-center justify-center gap-2 font-mono text-xs uppercase ${
                        view === "index" ? "bg-ink text-paper" : "bg-paper text-ink"
                      }`}
                    >
                      <List className="h-4 w-4" aria-hidden="true" />
                      Index List
                    </button>
                  </div>
                </div>
              </>
            )}

            <div className="space-y-2">
              <span className="block font-mono text-xs uppercase tracking-wider text-ink">
                Environmental Track
              </span>
              <div className="grid grid-cols-1 gap-2">
                {(["All", ...EVENT_CONFIG.categories] as const).map((cat) => {
                  const active = category === cat;
                  const count =
                    cat === "All" ? totalAvailable : categoryCounts.get(cat) ?? 0;
                  const showCount = totalAvailable > 0 && (cat === "All" || count > 0);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setCategory(cat);
                        setVisibleCount(6);
                        setMobileFiltersOpen(false);
                      }}
                      className={`min-h-[48px] px-3.5 py-2 border border-ink font-mono text-xs uppercase tracking-wider flex items-center justify-between text-left ${
                        active ? "bg-lime font-semibold text-ink" : "bg-paper text-ink"
                      }`}
                    >
                      <span>{cat}</span>
                      {showCount && (
                        <span className="tabular-nums opacity-75">({count})</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-3 pt-2 border-t border-ink/20">
              <button
                type="button"
                onClick={() => {
                  resetFilters();
                  setMobileFiltersOpen(false);
                }}
                className="flex-1 min-h-[48px] border border-ink bg-paper px-4 font-mono text-xs uppercase tracking-wider text-ink"
              >
                Reset All
              </button>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="flex-1 min-h-[48px] border border-ink bg-lime px-4 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm"
              >
                Show {items.length} Results
              </button>
            </div>
          </div>
        </div>
      )}

      {hasSamples && (
        <div className="border border-ink bg-lime/40 px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-ink flex items-center justify-between gap-4">
          <span>Development sample — not a real submission</span>
          <span className="hidden sm:inline text-charcoal">
            Specimen Archive Preview
          </span>
        </div>
      )}

      {/* Loading skeletons with transform-only shimmer */}
      {loading && (
        <div
          className="grid grid-cols-1 md:grid-cols-12 gap-6"
          aria-label="Loading showcase items"
        >
          {[7, 5, 12].map((span, n) => (
            <div
              key={n}
              className={`${
                span === 7
                  ? "md:col-span-7"
                  : span === 5
                  ? "md:col-span-5"
                  : "md:col-span-12"
              } relative overflow-hidden border border-ink/30 bg-mint h-80 skeleton-shimmer`}
            />
          ))}
        </div>
      )}

      {/* Error state — strictly distinct from empty states */}
      {!loading && error && (
        <div
          role="alert"
          className="border border-ink bg-mint p-6 sm:p-10 text-center space-y-4"
        >
          <RootSystemIllustration caption={null} className="w-24 h-20 mx-auto" />
          <div className="space-y-1.5">
            <h2 className="font-serif text-2xl sm:text-3xl text-forest">
              Unable to load archive right now.
            </h2>
            <p className="text-sm text-charcoal max-w-md mx-auto">
              {error}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setLoading(true);
              setRetryTick((t) => t + 1);
            }}
            className="min-h-[48px] border border-ink bg-lime px-6 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm"
          >
            Retry
          </button>
        </div>
      )}

      {/* State 1: NO PUBLISHED PROJECTS YET (total = 0 and no filters applied — NOT an error!) */}
      {!loading && !error && totalAvailable === 0 && !hasActiveFilters && (
        <section
          aria-live="polite"
          className="border border-ink bg-mint px-5 py-8 sm:px-10 sm:py-10 text-center space-y-5"
        >
          <EmptyArchiveSpecimen reduced={reduced} />

          <div className="space-y-2 max-w-xl mx-auto">
            <h2 className="font-serif text-2xl sm:text-3xl tracking-tight text-forest">
              The archive is <em className="italic font-normal text-ink">just beginning</em>.
            </h2>
            <p className="text-sm sm:text-base text-charcoal leading-relaxed">
              Approved projects whose creators opted in to public showcase consent will appear here after institutional review.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
            {submissionsClosed ? (
              <span className="border border-ink/40 bg-paper px-5 py-3 font-mono text-xs uppercase tracking-wider text-charcoal">
                Submissions have closed
              </span>
            ) : (
              <Link
                href="/submit"
                className="w-full sm:w-auto inline-flex min-h-[48px] items-center justify-center gap-2 border border-ink bg-lime px-6 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
              >
                Submit your innovation
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
            <Link
              href="/guidelines"
              className="w-full sm:w-auto inline-flex min-h-[48px] items-center justify-center gap-2 border border-ink bg-paper px-6 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-ink hover:bg-sage/40"
            >
              Read Guidelines
            </Link>
          </div>
        </section>
      )}

      {/* State 2: NO MATCHES (active search/filter returned 0 results) */}
      {!loading &&
        !error &&
        items.length === 0 &&
        (totalAvailable > 0 || hasActiveFilters) && (
          <section
            aria-live="polite"
            className="border border-ink bg-mint px-5 py-8 sm:px-10 sm:py-10 text-center space-y-5"
          >
            <div className="space-y-2 max-w-xl mx-auto">
              <h2 className="font-serif text-2xl sm:text-3xl text-forest">
                No specimens match your search.
              </h2>
              <p className="text-sm text-charcoal">
                Remove one of the active filters below or browse another environmental track.
              </p>
            </div>

            {/* Active removable filter chips */}
            {hasActiveFilters && (
              <div
                className="flex flex-wrap items-center justify-center gap-2"
                aria-label="Active filters"
              >
                {category !== "All" && (
                  <button
                    type="button"
                    onClick={() => setCategory("All")}
                    className="inline-flex min-h-[44px] items-center gap-1.5 border border-ink bg-paper px-3 py-1.5 font-mono text-xs uppercase text-ink hover:bg-lime"
                  >
                    <span>Track: {category}</span>
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
                {search.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="inline-flex min-h-[44px] items-center gap-1.5 border border-ink bg-paper px-3 py-1.5 font-mono text-xs text-ink hover:bg-lime"
                  >
                    <span>Query: &ldquo;{search.trim()}&rdquo;</span>
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
                {sort !== "latest" && (
                  <button
                    type="button"
                    onClick={() => setSort("latest")}
                    className="inline-flex min-h-[44px] items-center gap-1.5 border border-ink bg-paper px-3 py-1.5 font-mono text-xs uppercase text-ink hover:bg-lime"
                  >
                    <span>Sort: Featured</span>
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={resetFilters}
                className="min-h-[48px] border border-ink bg-lime px-6 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm"
              >
                Clear filters
              </button>
            </div>

            {suggestedCategories.length > 0 && (
              <div className="border-t border-ink/20 pt-4 space-y-2.5">
                <p className="font-mono text-[11px] uppercase tracking-widest text-charcoal">
                  Tracks with published entries
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {suggestedCategories.map(([cat, count]) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setCategory(cat as EnvironmentalCategory);
                        setSearch("");
                        setVisibleCount(6);
                      }}
                      className="min-h-[44px] border border-ink bg-paper px-3.5 py-2 font-mono text-xs uppercase tracking-wider text-ink hover:bg-sage/60"
                    >
                      {cat} ({count})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

      {/* GRID VIEW: Zero-orphan dense bento specimen cards */}
      {!loading && !error && visibleItems.length > 0 && view === "grid" && (
        <motion.div
          layout={!reduced}
          className="grid grid-cols-1 md:grid-cols-12 grid-flow-dense gap-6"
        >
          <AnimatePresence mode="popLayout">
            {visibleItems.map((proj, idx) => {
              const span = spans[idx] ?? 12;
              const colClass =
                span === 12
                  ? "md:col-span-12"
                  : span === 7
                  ? "md:col-span-7"
                  : span === 5
                  ? "md:col-span-5"
                  : "md:col-span-4";
              const isHeroWide = span === 12;
              const hasPdf = proj.files.some((f) => f.fileType === "pdf");
              const hasPpt = proj.files.some((f) => f.fileType === "ppt");

              return (
                <motion.div
                  key={proj.id}
                  layout={!reduced}
                  initial={reduced ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.36, ease: EASE_EDITORIAL }}
                  className={`${colClass} flex min-w-0`}
                >
                  <Link
                    href={`/showcase/${proj.slug}`}
                    className={`group relative w-full border border-ink bg-paper transition-shadow duration-200 hover:shadow-hard focus-visible:shadow-hard ${
                      isHeroWide
                        ? "grid grid-cols-1 md:grid-cols-12"
                        : "flex flex-col justify-between"
                    }`}
                  >
                    {/* Corner crop-marks that extend on hover/focus */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-1 -left-1 h-2.5 w-2.5 border-t-2 border-l-2 border-ink opacity-0 transition-all duration-200 group-hover:opacity-100 group-hover:-top-1.5 group-hover:-left-1.5 group-focus-visible:opacity-100"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-1 -right-1 h-2.5 w-2.5 border-b-2 border-r-2 border-ink opacity-0 transition-all duration-200 group-hover:opacity-100 group-hover:-bottom-1.5 group-hover:-right-1.5 group-focus-visible:opacity-100"
                    />

                    {/* Image frame */}
                    <div
                      className={`${
                        isHeroWide
                          ? "md:col-span-6 border-b md:border-b-0 md:border-r border-ink"
                          : "border-b border-ink"
                      } p-3 bg-mint/60`}
                    >
                      <motion.div
                        layoutId={
                          reduced ? undefined : `project-hero-${proj.slug}`
                        }
                        className={`relative w-full overflow-hidden border border-ink/40 bg-paper ${
                          span === 7
                            ? "aspect-[16/9]"
                            : isHeroWide
                            ? "aspect-[16/10] md:h-full md:min-h-[260px]"
                            : "aspect-[4/3]"
                        }`}
                      >
                        {proj.thumbnailUrl && (
                          <Image
                            src={proj.thumbnailUrl}
                            alt={proj.ideaTitle}
                            fill
                            sizes={
                              isHeroWide || span === 7
                                ? "(max-width: 768px) 100vw, 55vw"
                                : "(max-width: 768px) 100vw, 35vw"
                            }
                            className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04] group-focus-visible:scale-[1.04]"
                          />
                        )}
                        {proj.featured && (
                          <span className="absolute top-2.5 left-2.5 border border-ink bg-lime px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-ink">
                            Featured
                          </span>
                        )}
                      </motion.div>
                    </div>

                    {/* Specimen metadata & copy */}
                    <div
                      className={`${
                        isHeroWide ? "md:col-span-6" : "flex-1"
                      } min-w-0 flex flex-col justify-between`}
                    >
                      <div className="p-5 space-y-3">
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider border-b border-ink/15 pb-2">
                          <span className="text-forest font-semibold truncate">
                            {String(idx + 1).padStart(2, "0")} · {proj.category}
                          </span>
                          <span className="text-charcoal/80 shrink-0">
                            {proj.submissionCode}
                          </span>
                        </div>

                        <h2
                          className={`font-serif text-ink group-hover:text-forest transition-colors leading-snug ${
                            isHeroWide
                              ? "text-2xl sm:text-3xl"
                              : "text-xl sm:text-2xl"
                          }`}
                        >
                          {proj.ideaTitle}
                        </h2>

                        <p className="text-sm text-charcoal line-clamp-3 leading-relaxed">
                          {proj.description}
                        </p>
                      </div>

                      <div className="px-5 py-3 border-t border-ink/15 flex items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-wider text-ink bg-mint/40">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="truncate">{proj.prototypeStatus}</span>
                          {hasPdf && (
                            <span className="inline-flex items-center gap-1 text-forest shrink-0">
                              <FileText
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              PDF
                            </span>
                          )}
                          {hasPpt && (
                            <span className="inline-flex items-center gap-1 text-forest shrink-0">
                              <Presentation
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              PPT
                            </span>
                          )}
                        </div>
                        <ArrowUpRight
                          className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:rotate-45 group-focus-visible:rotate-45"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* INDEX VIEW: Ruled printed-contents table */}
      {!loading && !error && visibleItems.length > 0 && view === "index" && (
        <div className="border border-ink bg-paper overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="border-b border-ink bg-mint font-mono text-[11px] uppercase tracking-widest text-forest">
              <tr>
                <th className="px-4 py-3.5 w-14">No.</th>
                <th className="px-4 py-3.5 w-36">Specimen ID</th>
                <th className="px-4 py-3.5">Innovation Title</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Stage</th>
                <th className="px-4 py-3.5 w-24 text-right">Files</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/20 text-sm">
              {visibleItems.map((proj, idx) => {
                const hasPdf = proj.files.some((f) => f.fileType === "pdf");
                const hasPpt = proj.files.some((f) => f.fileType === "ppt");
                return (
                  <tr
                    key={proj.id}
                    className="group hover:bg-mint/70 transition-colors"
                  >
                    <td className="px-4 py-4 font-mono text-xs text-charcoal">
                      {String(idx + 1).padStart(2, "0")}
                    </td>
                    <td className="px-4 py-4 font-mono text-xs text-forest font-semibold whitespace-nowrap">
                      {proj.submissionCode}
                    </td>
                    <td className="px-4 py-4">
                      <Link
                        href={`/showcase/${proj.slug}`}
                        className="font-serif text-lg text-ink group-hover:text-forest underline decoration-transparent group-hover:decoration-forest underline-offset-4 transition-colors"
                      >
                        {proj.ideaTitle}
                      </Link>
                    </td>
                    <td className="px-4 py-4 font-mono text-xs text-charcoal whitespace-nowrap">
                      {proj.category}
                    </td>
                    <td className="px-4 py-4 font-mono text-xs text-charcoal whitespace-nowrap">
                      {proj.prototypeStatus}
                    </td>
                    <td className="px-4 py-4 text-right font-mono text-xs text-forest whitespace-nowrap">
                      {[hasPdf ? "PDF" : null, hasPpt ? "PPT" : null]
                        .filter(Boolean)
                        .join(" · ") || "IMG"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Load More Pagination */}
      {!loading && !error && items.length > visibleItems.length && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + 6)}
            className="w-full sm:w-auto min-h-[48px] border border-ink bg-lime px-6 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm hover:bg-lime/90"
          >
            Load More Specimens ({items.length - visibleItems.length} remaining)
          </button>
        </div>
      )}
    </div>
  );
}
