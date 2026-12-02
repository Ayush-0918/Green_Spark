import Link from "next/link";
import Image from "next/image";
import { EVENT_CONFIG } from "@/config/event";
import { BrandLogos } from "./BrandLogos";

export function Footer() {
  return (
    <footer className="relative border-t border-ink bg-ink text-paper overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 border-b border-paper/15 pb-12">
          <div className="md:col-span-5 space-y-5">
            <BrandLogos compact />
            <div className="font-mono text-xs uppercase tracking-widest text-lime pt-1">
              {EVENT_CONFIG.name}
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl tracking-tight text-paper">
              {EVENT_CONFIG.tagline}
            </h2>
            <p className="text-sm text-paper/75 max-w-md leading-relaxed">
              Organized by {EVENT_CONFIG.organizer.full}.{" "}
              {EVENT_CONFIG.participation.format}.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="font-mono text-xs uppercase tracking-widest text-paper/60">
              Platform
            </h3>
            <ul className="space-y-1 text-sm">
              {[
                { href: "/", label: "Overview" },
                { href: "/submit", label: "Submit Innovation" },
                { href: "/showcase", label: "Innovation Showcase" },
                { href: "/guidelines", label: "Participation Guidelines" },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-[44px] items-center hover:text-lime transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4 space-y-4">
            <h3 className="font-mono text-xs uppercase tracking-widest text-paper/60">
              Event &amp; Host Campus
            </h3>
            <div className="border border-paper/20 bg-forest/40 p-2">
              <div className="relative aspect-[2/1] w-full overflow-hidden">
                <Image
                  src="/images/ct-campus-gate-entrance.jpg"
                  alt="CT Group of Institutions Shahpur Campus gateway"
                  fill
                  sizes="(max-width: 768px) 100vw, 360px"
                  className="object-cover"
                />
              </div>
            </div>
            <dl className="space-y-2 text-sm text-paper/80">
              <div>
                <dt className="font-mono text-[11px] uppercase tracking-wider text-paper/50">
                  Event Date &amp; Deadline
                </dt>
                <dd>
                  {EVENT_CONFIG.dates.eventDateDisplay} · Closes{" "}
                  {EVENT_CONFIG.dates.deadlineDisplay}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[11px] uppercase tracking-wider text-paper/50">
                  Organizer Inquiries
                </dt>
                <dd>
                  Email: {EVENT_CONFIG.contact.email} · Phone:{" "}
                  {EVENT_CONFIG.contact.phone}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="pt-6 pb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-paper/70 font-mono">
          <p>
            © 2026 {EVENT_CONFIG.organizer.institution} ·{" "}
            {EVENT_CONFIG.organizer.council}
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <Link
              href="/privacy"
              className="inline-flex min-h-[44px] items-center hover:text-lime transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="inline-flex min-h-[44px] items-center hover:text-lime transition-colors"
            >
              Terms of Participation
            </Link>
          </div>
        </div>
      </div>

      {/* Huge cropped editorial wordmark bleeding off bottom edge with lime detail line */}
      <div className="border-t border-lime/80 pt-3 overflow-hidden select-none" aria-hidden="true">
        <div className="font-serif font-bold tracking-[-0.04em] leading-[0.76] text-[clamp(3.6rem,14vw,12.5rem)] text-emerald whitespace-nowrap text-center -mb-[0.14em]">
          GREEN SPARK
        </div>
      </div>
    </footer>
  );
}
