"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { BrandLogos } from "./BrandLogos";
import { EVENT_CONFIG } from "@/config/event";

const NAV_LINKS = [
  { href: "/", label: "Overview" },
  { href: "/#ctit-reveal", label: "Host" },
  { href: "/showcase", label: "Showcase" },
  { href: "/guidelines", label: "Guidelines" },
  { href: "/submit", label: "Submit Innovation" },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const openBtnRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  // Scroll lock, Escape to close, and focus trap inside full-height mobile sheet
  useEffect(() => {
    if (!mobileOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileOpen(false);
        openBtnRef.current?.focus();
        return;
      }
      if (e.key === "Tab" && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-ink bg-paper pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-2.5 sm:px-6 lg:px-8 h-[72px] sm:h-[86px] gap-2 sm:gap-4">
        <div className="flex items-center min-w-0">
          <Link
            href="/"
            className="inline-flex items-center min-h-[44px] py-1 min-w-0"
            aria-label={`${EVENT_CONFIG.name} home`}
          >
            <BrandLogos compact />
          </Link>
        </div>

        {/* Desktop navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-1 xl:gap-2"
        >
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            if (item.href === "/submit") {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="ml-3 inline-flex min-h-[44px] items-center gap-2 border border-ink bg-lime px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0 active:translate-y-0"
                >
                  Submit
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex min-h-[44px] items-center px-3 py-2 font-mono text-xs uppercase tracking-wider transition-colors ${
                  active
                    ? "text-ink font-semibold bg-mint border border-ink/25"
                    : "text-charcoal hover:text-ink border border-transparent hover:bg-mint/60"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Mobile/tablet menu button (48x48 touch target) */}
        <button
          ref={openBtnRef}
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-sheet"
          aria-label="Open navigation menu"
          className="lg:hidden inline-flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center border border-ink bg-paper text-ink active:bg-lime"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Full-height mobile menu sheet with focus trap & safe-area insets */}
      {mobileOpen && (
        <div
          id="mobile-nav-sheet"
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
          className="md:hidden fixed inset-0 z-[70] h-[100dvh] w-full bg-paper flex flex-col justify-between overscroll-contain-sheet pt-[env(safe-area-inset-top)] pb-[max(1.25rem,env(safe-area-inset-bottom))]"
        >
          <div className="flex items-center justify-between px-4 h-[72px] border-b border-ink">
            <span className="font-mono text-xs font-semibold uppercase tracking-widest text-forest">
              {EVENT_CONFIG.name}
            </span>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openBtnRef.current?.focus();
              }}
              aria-label="Close navigation menu"
              className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center border border-ink bg-paper text-ink"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <nav
            aria-label="Mobile navigation"
            className="flex-1 overflow-y-auto px-4 py-6 space-y-3"
          >
            {NAV_LINKS.map((item, idx) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex min-h-[52px] items-center justify-between border px-4 py-3 font-mono text-sm uppercase tracking-wider ${
                    item.href === "/submit"
                      ? "border-ink bg-lime text-ink font-semibold shadow-hard-sm"
                      : active
                      ? "border-ink bg-sage/60 text-ink font-semibold"
                      : "border-ink/30 bg-mint text-ink"
                  }`}
                >
                  <span>
                    <span className="text-xs text-forest mr-3">
                      0{idx + 1}
                    </span>
                    {item.label}
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-ink/20 px-4 pt-4 font-mono text-[11px] text-charcoal space-y-1">
            <div>{EVENT_CONFIG.organizer.full}</div>
            <div>Deadline: {EVENT_CONFIG.dates.deadlineDisplay}</div>
          </div>
        </div>
      )}
    </header>
  );
}
