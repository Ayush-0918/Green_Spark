"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { EASE_EDITORIAL } from "@/components/Motion";

export default function Template({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <>{children}</>;
  }

  // Keep opacity 1 on SSR/first paint so LCP is never delayed; subtle transform settles cleanly
  return (
    <motion.div
      initial={{ y: 4 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
    >
      {children}
    </motion.div>
  );
}
