import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, Calendar, MapPin, User } from "lucide-react";
import { EVENT_CONFIG } from "@/config/event";
import { HeroActionsAndCountdown } from "@/components/HeroActionsAndCountdown";
import { InAppBrowserBanner } from "@/components/InAppBrowserBanner";
import { BiosphereSpecimen } from "@/components/BiosphereSpecimen";
import {
  LeafVenationIllustration,
  RootSystemIllustration,
} from "@/components/BotanicalArt";
import { EditorialReveal } from "@/components/Motion";
import { FocusCategoriesGrid } from "@/components/FocusCategoriesGrid";
import { OfficialPosterSpotlight } from "@/components/OfficialPosterSpotlight";
import { CtitEmblemReveal } from "@/components/ctit/CtitEmblemReveal";
import { ParticipationTimeline } from "@/components/ParticipationTimeline";
import { FaqAccordion, type FaqItem } from "@/components/FaqAccordion";
import { DEV_SAMPLE_PROJECTS } from "@/services/mock";

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "who-can-participate",
    question: "Who is eligible to participate in GREEN SPARK 2026?",
    answer: `${EVENT_CONFIG.participation.format}. Students and individual innovators from any institution or discipline may submit an original environmental innovation.`,
  },
  {
    id: "team-or-individual",
    question: "Can we submit as a team?",
    answer:
      "GREEN SPARK 2026 is structured for individual participation. Each submission is registered under one primary participant.",
  },
  {
    id: "required-materials",
    question: "What files are required for a valid submission?",
    answer:
      "At least one prototype image (JPEG, PNG, or WebP, up to 5 MB each) is required. You may optionally attach one PDF brief (up to 10 MB), one PPT/PPTX deck (up to 15 MB), and a public https:// project or repository link. Total upload size is capped at 30 MB.",
  },
  {
    id: "public-privacy",
    question: "Will my contact details or unpublished ideas be shown publicly?",
    answer:
      "Never. Your email, phone number, and roll number are strictly private to event organizers. Only approved submissions where you explicitly opt in to Public Showcase Consent are displayed in the public gallery.",
  },
  {
    id: "rewards-judges",
    question: "What rewards and recognition are offered?",
    answer:
      "Winners and runners-up receive Winner Goodies, Special Recognition, and Certificates, alongside participation e-certificates for all valid entries from the Institution's Innovation Council (IIC), CT Institute of Technology. Panel member names will be announced shortly.",
  },
];

export default function HomePage() {
  const showDevSamples = process.env.NODE_ENV !== "production";
  const featuredSamples = showDevSamples ? DEV_SAMPLE_PROJECTS.slice(0, 3) : [];

  return (
    <div className="flex flex-col">
      <InAppBrowserBanner />
      {/* HERO — subtle single gradient wash + inline SVG topographic contours (never steals LCP) */}
      <section className="relative border-b border-ink bg-gradient-to-b from-mint/85 via-paper to-paper overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-8 animate-topo-drift"
        >
          <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern
                id="hero-topo-grid"
                width="320"
                height="320"
                patternUnits="userSpaceOnUse"
              >
                <g fill="none" stroke="#123D2B" strokeOpacity="0.14" strokeWidth="1.1">
                  <path d="M0 80 Q80 40 160 80 T320 80" />
                  <path d="M0 160 Q80 120 160 160 T320 160" />
                  <path d="M0 240 Q80 200 160 240 T320 240" />
                  <circle cx="220" cy="110" r="55" />
                  <circle cx="220" cy="110" r="90" strokeOpacity="0.09" />
                </g>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#hero-topo-grid)" />
          </svg>
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 bottom-0 w-full lg:w-1/2 bg-[radial-gradient(circle_at_60%_45%,rgba(221,235,221,0.45),transparent_70%)]"
        />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-12 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 items-center">
            <div className="min-w-0 lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 font-mono text-[11px] sm:text-xs uppercase tracking-widest text-forest">
                <span className="border border-ink bg-lime px-2.5 py-1 font-semibold text-ink">
                  {EVENT_CONFIG.name}
                </span>
                <span>{EVENT_CONFIG.dates.eventDateDisplay}</span>
                <span aria-hidden="true">·</span>
                <span>{EVENT_CONFIG.participation.format}</span>
              </div>

              <h1 className="font-serif text-[clamp(1.78rem,6.2vw,4.75rem)] leading-[1.03] tracking-[-0.03em] text-forest text-balance">
                <span className="block whitespace-nowrap">Small Ideas.</span>
                <span className="block whitespace-nowrap">Big Impact.</span>
                <span className="block">
                  <em className="italic font-normal text-ink hero-highlighter whitespace-nowrap">
                    Greener Tomorrow.
                  </em>
                </span>
              </h1>

              <p className="max-w-[54ch] text-base sm:text-[17px] text-charcoal leading-relaxed">
                National Pollution Control Day ideathon by{" "}
                <strong className="font-semibold text-ink">
                  Institution&apos;s Innovation Council
                </strong>{" "}
                (IIC), CT Institute of Technology, Shahpur — submit original ideas across ten tracks.
              </p>

              <HeroActionsAndCountdown />
            </div>

            <div className="lg:col-span-5">
              <BiosphereSpecimen />
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORY TICKER */}
      <div
        className="border-b border-ink bg-ink text-paper overflow-hidden py-3"
        aria-label="Environmental innovation categories"
      >
        <div className="flex w-max animate-ticker whitespace-nowrap font-mono text-xs uppercase tracking-widest">
          {[...EVENT_CONFIG.categories, ...EVENT_CONFIG.categories].map(
            (cat, i) => (
              <span key={`${cat}-${i}`} className="inline-flex items-center">
                <span className="px-5">{cat}</span>
                <span className="text-lime" aria-hidden="true">
                  ◆
                </span>
              </span>
            )
          )}
        </div>
      </div>

      {/* CINEMATIC 3D CTIT EMBLEM REVEAL (#ctit-reveal, dark #0B1F17 stage) */}
      <CtitEmblemReveal />

      {/* 01 — THE CHALLENGE (Asymmetric editorial split) */}
      <section id="challenge" className="scroll-mt-24 border-b border-ink bg-paper py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
              <div className="font-mono text-xs uppercase tracking-widest text-forest">
                01 — THE CHALLENGE
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl tracking-tight text-forest">
                Grounded engineering for{" "}
                <em className="italic font-normal">real</em> ecological strain.
              </h2>
              <LeafVenationIllustration className="w-full max-w-[230px]" />
            </div>

            <div className="lg:col-span-8 lg:border-l lg:border-ink/20 lg:pl-12 space-y-6 text-base sm:text-lg text-charcoal leading-relaxed max-w-[58ch]">
              <p>
                {EVENT_CONFIG.name} invites individual students and builders to
                submit practical solutions—across water, soil, clean energy,
                stubble alternatives, and e-waste recovery—evaluated on
                feasibility, ecological impact, originality, and clarity.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-0 border border-ink bg-mint">
                <div className="p-5 border-b sm:border-b-0 sm:border-r border-ink transition-transform duration-200 hover:-translate-y-0.5 hover:bg-paper">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-forest">
                    <span>Format</span>
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                  <div className="mt-2 font-serif text-xl text-ink">
                    Individual Entry
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-charcoal">
                    Open to all innovators
                  </div>
                </div>
                <div className="p-5 border-b sm:border-b-0 sm:border-r border-ink transition-transform duration-200 hover:-translate-y-0.5 hover:bg-paper">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-forest">
                    <span>Submission Period</span>
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                  <div className="mt-2 font-serif text-xl text-ink">
                    {EVENT_CONFIG.dates.eventDateDisplay}
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-charcoal">
                    Closes 4 Dec, 11:59 PM IST
                  </div>
                </div>
                <div className="p-5 transition-transform duration-200 hover:-translate-y-0.5 hover:bg-paper">
                  <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-forest">
                    <span>Host Institution</span>
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                  <div className="mt-2 font-serif text-xl text-ink">
                    Shahpur, Jalandhar
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-charcoal">
                    CT Institute of Technology
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 02 — NATIONAL POLLUTION CONTROL DAY & OFFICIAL POSTER */}
      <OfficialPosterSpotlight />

      {/* FULL-BLEED CAMPUS AERIAL DUOTONE BAND with slow Ken Burns zoom */}
      <section className="relative border-b border-ink bg-forest text-paper overflow-hidden">
        <div className="absolute inset-0 overflow-hidden">
          <Image
            src="/images/ct-campus-aerial.jpg"
            alt="Aerial view of CT Institute of Technology, Shahpur Campus, Jalandhar"
            fill
            sizes="100vw"
            className="object-cover opacity-35 grayscale contrast-125 animate-ken-burns"
          />
          <div className="absolute inset-0 bg-forest/75" aria-hidden="true" />
        </div>
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-22">
          <EditorialReveal className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              <div className="lg:col-span-8 space-y-3">
                <div className="font-mono text-xs uppercase tracking-widest text-lime">
                  HOST INSTITUTION · SHAHPUR CAMPUS, JALANDHAR
                </div>
                <h2 className="font-serif text-3xl sm:text-5xl tracking-tight text-paper leading-tight">
                  Hosted by the{" "}
                  <em className="italic font-normal text-lime">
                    Institution&apos;s Innovation Council
                  </em>{" "}
                  at CT Institute of Technology.
                </h2>
              </div>
              <div className="lg:col-span-4 lg:text-right font-mono text-xs uppercase tracking-widest text-paper/85">
                {EVENT_CONFIG.dates.eventDateDisplay} · Individual Ideathon
              </div>
            </div>
            <div className="border-t border-lime/70 pt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-widest text-paper/80">
              <span>CT INSTITUTE OF TECHNOLOGY · SHAHPUR CAMPUS</span>
              <span>AERIAL ARCHIVE PHOTOGRAPH</span>
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* 03 — FOCUS CATEGORIES (Exact 12-col non-ragged bento + 2 inverted cards) */}
      <section id="categories" className="scroll-mt-24 border-b border-ink bg-mint py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <EditorialReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-ink pb-6 mb-10">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-forest">
                03 — FOCUS CATEGORIES
              </div>
              <h2 className="mt-2 font-serif text-3xl sm:text-5xl tracking-tight text-forest">
                Ten tracks of{" "}
                <em className="italic font-normal">environmental</em> inquiry.
              </h2>
            </div>
            <p className="font-mono text-xs uppercase tracking-wider text-charcoal">
              Select 1 primary track on submission
            </p>
          </EditorialReveal>

          <FocusCategoriesGrid />
        </div>
      </section>

      {/* 04 — HOW PARTICIPATION WORKS (Ruled numbered list with scroll-linked lime rail) */}
      <section id="workflow" className="scroll-mt-24 border-b border-ink bg-paper py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-4 space-y-5">
              <div className="font-mono text-xs uppercase tracking-widest text-forest">
                04 — PARTICIPATION WORKFLOW
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl tracking-tight text-forest">
                From field note to{" "}
                <em className="italic font-normal">verified</em> submission.
              </h2>
              <p className="text-sm text-charcoal leading-relaxed max-w-[36ch]">
                No account creation is required to browse or submit. Drafts
                autosave in your browser until you finalize.
              </p>
              <RootSystemIllustration className="w-full max-w-[230px]" />
            </div>

            <div className="lg:col-span-8">
              <ParticipationTimeline />
            </div>
          </div>
        </div>
      </section>

      {/* 05 — JUDGING CRITERIA (Full-bleed dark forest/ink contrast band) */}
      <section id="criteria" className="scroll-mt-24 border-b border-ink bg-forest text-paper py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-paper/20 pb-8">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-lime">
                05 — JUDGING CRITERIA
              </div>
              <h2 className="mt-2 font-serif text-3xl sm:text-5xl tracking-tight text-paper">
                Evaluated on{" "}
                <em className="italic font-normal text-lime">100 points</em>.
              </h2>
            </div>
            <div className="font-mono text-xs uppercase tracking-widest text-paper/75">
              Panel: {EVENT_CONFIG.judges.panelStatus}
            </div>
          </div>

          {/* Segmented 30/30/25/15 proportional bar */}
          <div className="mt-10">
            <div
              className="flex h-10 w-full border border-paper/40 overflow-hidden"
              role="img"
              aria-label="Judging weight distribution: Practicality 30%, Environmental Impact 30%, Creativity 25%, Presentation 15%"
            >
              <div
                style={{ width: "30%" }}
                className="bg-lime text-ink flex items-center justify-center font-mono text-xs font-bold border-r border-ink"
              >
                30%
              </div>
              <div
                style={{ width: "30%" }}
                className="bg-paper text-ink flex items-center justify-center font-mono text-xs font-bold border-r border-ink"
              >
                30%
              </div>
              <div
                style={{ width: "25%" }}
                className="bg-sage text-ink flex items-center justify-center font-mono text-xs font-bold border-r border-ink"
              >
                25%
              </div>
              <div
                style={{ width: "15%" }}
                className="bg-ink text-lime flex items-center justify-center font-mono text-xs font-bold"
              >
                15%
              </div>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {EVENT_CONFIG.judgingCriteria.map((criterion, idx) => (
              <div
                key={criterion.id}
                className="border border-paper/25 bg-ink/40 p-6 flex flex-col justify-between gap-4"
              >
                <div className="flex items-baseline justify-between">
                  <span className="font-mono text-xs text-lime">
                    0{idx + 1}
                  </span>
                  <span className="font-mono text-2xl font-semibold text-paper">
                    {criterion.maxPoints}
                    <span className="text-xs text-paper/60 ml-1">pts</span>
                  </span>
                </div>
                <div>
                  <h3 className="font-serif text-xl text-paper">
                    {criterion.label}
                  </h3>
                  <p className="mt-2 text-sm text-paper/75 leading-relaxed">
                    {criterion.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 06 — REWARDS & RECOGNITION */}
      <section id="rewards" className="scroll-mt-24 border-b border-ink bg-mint py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-3">
              <div className="font-mono text-xs uppercase tracking-widest text-forest">
                06 — REWARDS &amp; RECOGNITION
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl tracking-tight text-forest">
                Official recognition{" "}
                <em className="italic font-normal">tiers</em>.
              </h2>
              <p className="text-sm sm:text-base text-charcoal leading-relaxed">
                {EVENT_CONFIG.rewards.details}
              </p>
            </div>

            <div className="lg:col-span-7 border border-ink bg-paper">
              <div className="grid grid-cols-12 border-b border-ink bg-sage/50 px-5 py-3 font-mono text-xs uppercase tracking-widest text-ink">
                <div className="col-span-5">Standing</div>
                <div className="col-span-7">Award / Recognition</div>
              </div>
              <div className="divide-y divide-ink/25">
                {EVENT_CONFIG.rewards.tiers.map((tier) => (
                  <div
                    key={tier.rank}
                    className="grid grid-cols-12 px-5 py-4 items-center"
                  >
                    <div className="col-span-5 font-serif text-lg text-ink">
                      {tier.rank}
                    </div>
                    <div className="col-span-7 font-mono text-xs uppercase tracking-wider text-charcoal">
                      {tier.reward}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 07 — FEATURED INNOVATIONS */}
      <section id="featured" className="scroll-mt-24 border-b border-ink bg-paper py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-ink pb-6 mb-10">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-forest">
                07 — FEATURED INNOVATIONS
              </div>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl tracking-tight text-forest">
                Public <em className="italic font-normal">showcase</em> preview.
              </h2>
            </div>
            <Link
              href="/showcase"
              className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-ink underline decoration-emerald decoration-2 underline-offset-4 hover:text-forest"
            >
              View full showcase
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {featuredSamples.length > 0 ? (
            <div className="space-y-4">
              <div className="border border-ink bg-lime/35 px-4 py-2 font-mono text-xs uppercase tracking-wider text-ink">
                Development sample — not a real submission (Part A UI preview)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {featuredSamples.map((proj) => (
                  <Link
                    key={proj.id}
                    href={`/showcase/${proj.slug}`}
                    className="group border border-ink bg-paper flex flex-col justify-between transition-transform hover:-translate-y-0.5"
                  >
                    <div>
                      <div className="relative aspect-[16/10] w-full border-b border-ink bg-mint overflow-hidden">
                        {proj.thumbnailUrl && (
                          <Image
                            src={proj.thumbnailUrl}
                            alt={proj.ideaTitle}
                            fill
                            sizes="(max-width: 768px) 100vw, 33vw"
                            className="object-cover"
                          />
                        )}
                      </div>
                      <div className="p-5 space-y-2">
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-forest">
                          <span>{proj.category}</span>
                          <span className="text-charcoal/70">
                            {proj.submissionCode}
                          </span>
                        </div>
                        <h3 className="font-serif text-xl text-ink group-hover:text-forest transition-colors">
                          {proj.ideaTitle}
                        </h3>
                        <p className="text-sm text-charcoal line-clamp-3 leading-relaxed">
                          {proj.description}
                        </p>
                      </div>
                    </div>
                    <div className="px-5 py-3 border-t border-ink/15 flex items-center justify-between font-mono text-xs uppercase tracking-wider text-ink">
                      <span>{proj.prototypeStatus}</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div className="border border-ink bg-mint p-10 text-center space-y-3">
              <p className="font-serif text-2xl text-forest">
                No approved public innovations published yet.
              </p>
              <p className="text-sm text-charcoal max-w-md mx-auto">
                Be among the first to submit an environmental innovation for{" "}
                {EVENT_CONFIG.name}.
              </p>
              <div className="pt-2">
                <Link
                  href="/submit"
                  className="inline-flex items-center gap-2 border border-ink bg-lime px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm"
                >
                  Submit Your Innovation
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* HOST CAMPUS & ORGANIZER GALLERY (Varied editorial frames) */}
      <section id="organizer" className="scroll-mt-24 border-b border-ink bg-mint py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <EditorialReveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-ink pb-6">
            <div className="space-y-2">
              <div className="font-mono text-xs uppercase tracking-widest text-forest">
                ABOUT THE ORGANIZER
              </div>
              <h2 className="font-serif text-3xl sm:text-4xl tracking-tight text-forest">
                CT Institute of Technology,{" "}
                <em className="italic font-normal">Shahpur Campus</em>
              </h2>
            </div>
            <div className="bg-white border border-ink p-2 shrink-0 self-start">
              <Image
                src="/brand/ctit-logo.png"
                alt="CT Institute of Technology (CTIT), Punjab official logo"
                width={90}
                height={80}
                className="h-20 w-auto object-contain"
              />
            </div>
          </EditorialReveal>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <figure className="md:col-span-7 border border-ink bg-paper">
              <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-ink">
                <Image
                  src="/images/ct-campus-gate-day.jpg"
                  alt="CT Institute of Technology main entrance gate, Shahpur Campus"
                  fill
                  sizes="(max-width: 768px) 100vw, 58vw"
                  className="object-cover"
                />
              </div>
              <figcaption className="px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-charcoal">
                Main Entrance — CT Institute of Technology, Shahpur Campus
              </figcaption>
            </figure>

            <div className="md:col-span-5 space-y-6">
              <figure className="border border-ink bg-paper">
                <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-ink">
                  <Image
                    src="/images/ct-campus-building.jpg"
                    alt="CT Institute of Technology academic block and green campus lawns"
                    fill
                    sizes="(max-width: 768px) 100vw, 42vw"
                    className="object-cover"
                  />
                </div>
                <figcaption className="px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-charcoal">
                  Academic Block &amp; Campus Lawns
                </figcaption>
              </figure>

              <figure className="border border-ink bg-paper">
                <div className="relative aspect-[2/1] w-full overflow-hidden border-b border-ink">
                  <Image
                    src="/images/ct-campus-gate-entrance.jpg"
                    alt="CT Institute of Technology Shahpur campus gateway"
                    fill
                    sizes="(max-width: 768px) 100vw, 42vw"
                    className="object-cover"
                  />
                </div>
                <figcaption className="px-4 py-2.5 font-mono text-[11px] uppercase tracking-wider text-charcoal">
                  Shahpur Campus Gateway, Jalandhar
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* 08 — FAQ */}
      <section id="faq" className="scroll-mt-24 bg-paper py-16 sm:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 space-y-2">
            <div className="font-mono text-xs uppercase tracking-widest text-forest">
              08 — FREQUENTLY ASKED QUESTIONS
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl tracking-tight text-forest">
              Clarifications &amp;{" "}
              <em className="italic font-normal">eligibility</em>.
            </h2>
          </div>

          <FaqAccordion items={FAQ_ITEMS} />
        </div>
      </section>
    </div>
  );
}
