"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useReducedMotion } from "@/hooks/useReducedMotion";

interface MagneticLinkProps {
  href: string;
  children: ReactNode;
  className?: string;
}

/**
 * Primary CTA with subtle magnetic pointer pull, lime fill, and active press state.
 * Respects prefers-reduced-motion.
 */
export function MagneticLink({
  href,
  children,
  className = "",
}: MagneticLinkProps) {
  const ref = useRef<HTMLAnchorElement>(null);
  const reduced = useReducedMotion();
  const [pull, setPull] = useState({ x: 0, y: 0 });

  function onPointerMove(e: React.PointerEvent<HTMLAnchorElement>) {
    if (reduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = ((e.clientX - rect.left) / rect.width - 0.5) * 6;
    const dy = ((e.clientY - rect.top) / rect.height - 0.5) * 6;
    setPull({ x: dx, y: dy });
  }

  function onPointerLeave() {
    setPull({ x: 0, y: 0 });
  }

  return (
    <Link
      ref={ref}
      href={href}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      style={
        reduced
          ? undefined
          : {
              transform: `translate3d(${pull.x}px, ${pull.y}px, 0)`,
              transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
            }
      }
      className={className}
    >
      {children}
    </Link>
  );
}
