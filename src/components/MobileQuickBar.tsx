"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Compass } from "lucide-react";

const HIDDEN_PREFIXES = ["/submit", "/admin", "/judge", "/login"];

/**
 * Sticky bottom thumb bar on mobile viewports (< 768px), hidden inside the
 * submit flow and staff portals so it never interferes with form actions.
 */
export function MobileQuickBar() {
  const pathname = usePathname();
  if (HIDDEN_PREFIXES.some((p) => pathname.startsWith(p))) {
    return null;
  }

  return (
    <nav
      aria-label="Quick mobile actions"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-ink bg-paper/98 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-2 gap-2.5">
        <Link
          href="/showcase"
          className="inline-flex min-h-[48px] items-center justify-center gap-2 border border-ink bg-paper px-3 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-ink active:bg-sage/40"
        >
          <Compass className="h-4 w-4" aria-hidden="true" />
          Showcase
        </Link>
        <Link
          href="/submit"
          className="inline-flex min-h-[48px] items-center justify-center gap-2 border border-ink bg-lime px-3 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-hard-sm active:translate-y-0.5"
        >
          Submit
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </nav>
  );
}
