"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useDevicePerformance } from "@/hooks/useDevicePerformance";

interface MagneticLinkProps {
  href: string;
  children: ReactNode;
  className?: string;
}

/**
 * Primary CTA with subtle magnetic pointer pull strictly under fine mouse pointers.
 * Respects prefers-reduced-motion and touch/coarse devices.
 */
export function MagneticLink({
  href,
  children,
  className = "",
}: MagneticLinkProps) {
  const ref = useRef<HTMLAnchorElement>(null);
  const { shouldSimplifyMotion } = useDevicePerformance();
  const [pull, setPull] = useState({ x: 0, y: 0 });

  function onPointerMove(e: React.PointerEvent<HTMLAnchorElement>) {
    if (shouldSimplifyMotion || e.pointerType !== "mouse" || !ref.current) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia &&
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      return;
    }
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
        shouldSimplifyMotion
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
