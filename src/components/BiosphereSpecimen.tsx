"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  motion,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { useDevicePerformance } from "@/hooks/useDevicePerformance";
import { EASE_EDITORIAL, useTabVisible } from "@/components/Motion";

const CAPTION_TEXT = "FIG. 01 — BIOSPHERE SPECIMEN";

interface SpecimenIds {
  glassFill: string;
  rimHighlight: string;
  emeraldCaustic: string;
  budGlow: string;
  soilFill: string;
  moistureShade: string;
  contactShadow: string;
  contactReflection: string;
  globeClip: string;
  leafDarkGrad: string;
  leafMidGrad: string;
  leafLimeGrad: string;
  pebbleDef: string;
}

function SpecimenDefs({ ids }: { ids: SpecimenIds }) {
  return (
    <defs>
      {/* Clean cool light-mint to pale-sage glass fill (zero muddy grey cast) */}
      <radialGradient id={ids.glassFill} cx="34%" cy="24%" r="74%">
        <stop offset="0%" stopColor="#FCFCF5" stopOpacity="0.96" />
        <stop offset="56%" stopColor="#F5FAF5" stopOpacity="0.8" />
        <stop offset="100%" stopColor="#DDEBDD" stopOpacity="0.54" />
      </radialGradient>

      {/* Upper-left rim highlight gradient */}
      <linearGradient id={ids.rimHighlight} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FCFCF5" stopOpacity="0.95" />
        <stop offset="45%" stopColor="#F5FAF5" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#DDEBDD" stopOpacity="0" />
      </linearGradient>

      {/* Subtle emerald caustic glow near bottom interior */}
      <radialGradient id={ids.emeraldCaustic} cx="52%" cy="86%" r="36%">
        <stop offset="0%" stopColor="#248A57" stopOpacity="0.14" />
        <stop offset="65%" stopColor="#DDEBDD" stopOpacity="0.06" />
        <stop offset="100%" stopColor="#DDEBDD" stopOpacity="0" />
      </radialGradient>

      {/* Restrained lime aura behind apical bud (never neon) */}
      <radialGradient id={ids.budGlow} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#C5E86C" stopOpacity="0.48" />
        <stop offset="55%" stopColor="#C5E86C" stopOpacity="0.14" />
        <stop offset="100%" stopColor="#C5E86C" stopOpacity="0" />
      </radialGradient>

      {/* Layered soil strata gradient */}
      <linearGradient id={ids.soilFill} x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#DDEBDD" stopOpacity="0.88" />
        <stop offset="38%" stopColor="#248A57" stopOpacity="0.22" />
        <stop offset="100%" stopColor="#123D2B" stopOpacity="0.34" />
      </linearGradient>

      {/* Subtle moisture shading directly under root crown */}
      <radialGradient id={ids.moistureShade} cx="50%" cy="22%" r="54%">
        <stop offset="0%" stopColor="#123D2B" stopOpacity="0.22" />
        <stop offset="70%" stopColor="#248A57" stopOpacity="0.07" />
        <stop offset="100%" stopColor="#248A57" stopOpacity="0" />
      </radialGradient>

      {/* Soft contact shadow + reflection beneath sphere */}
      <radialGradient id={ids.contactShadow} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#0A1F15" stopOpacity="0.18" />
        <stop offset="62%" stopColor="#123D2B" stopOpacity="0.06" />
        <stop offset="100%" stopColor="#123D2B" stopOpacity="0" />
      </radialGradient>

      <radialGradient id={ids.contactReflection} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#C5E86C" stopOpacity="0.22" />
        <stop offset="70%" stopColor="#DDEBDD" stopOpacity="0.08" />
        <stop offset="100%" stopColor="#DDEBDD" stopOpacity="0" />
      </radialGradient>

      {/* Multi-tone botanical leaf fills */}
      <linearGradient id={ids.leafDarkGrad} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#248A57" stopOpacity="0.92" />
        <stop offset="100%" stopColor="#123D2B" stopOpacity="0.96" />
      </linearGradient>

      <linearGradient id={ids.leafMidGrad} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DDEBDD" />
        <stop offset="100%" stopColor="#7BB48A" />
      </linearGradient>

      <linearGradient id={ids.leafLimeGrad} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DDF29C" />
        <stop offset="100%" stopColor="#C5E86C" />
      </linearGradient>

      <clipPath id={ids.globeClip}>
        <circle cx="250" cy="214" r="182" />
      </clipPath>

      {/* Reusable pebble shape */}
      <g id={ids.pebbleDef}>
        <ellipse
          cx="0"
          cy="0"
          rx="5"
          ry="3.2"
          fill="#FCFCF5"
          fillOpacity="0.72"
          stroke="#123D2B"
          strokeOpacity="0.45"
          strokeWidth="0.9"
        />
      </g>
    </defs>
  );
}

function SpecimenBackGrid({ reduced }: { reduced: boolean }) {
  return (
    <motion.g
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.35, ease: EASE_EDITORIAL }}
    >
      {/* Back-facing fainter depth graticule lines */}
      <ellipse
        cx="250"
        cy="214"
        rx="64"
        ry="182"
        stroke="#123D2B"
        strokeOpacity="0.16"
        strokeWidth="0.95"
      />
      <ellipse
        cx="250"
        cy="214"
        rx="126"
        ry="182"
        stroke="#123D2B"
        strokeOpacity="0.11"
        strokeWidth="0.9"
      />
      <ellipse
        cx="250"
        cy="214"
        rx="182"
        ry="54"
        stroke="#123D2B"
        strokeOpacity="0.18"
        strokeWidth="0.95"
      />
      <ellipse
        cx="250"
        cy="214"
        rx="182"
        ry="118"
        stroke="#123D2B"
        strokeOpacity="0.11"
        strokeWidth="0.9"
      />
      <line
        x1="68"
        y1="214"
        x2="432"
        y2="214"
        stroke="#123D2B"
        strokeOpacity="0.13"
        strokeWidth="0.9"
      />
      <line
        x1="250"
        y1="32"
        x2="250"
        y2="396"
        stroke="#123D2B"
        strokeOpacity="0.13"
        strokeWidth="0.9"
      />
    </motion.g>
  );
}

function SpecimenSoilAndRoots({
  ids,
  reduced,
}: {
  ids: SpecimenIds;
  reduced: boolean;
}) {
  return (
    <g>
      {/* Layered soil horizon rising softly on entrance */}
      <motion.g
        initial={reduced ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.4, ease: EASE_EDITORIAL }}
      >
        <path
          d="M64 316 Q152 296 250 308 T436 306 L436 402 L64 402 Z"
          fill={`url(#${ids.soilFill})`}
        />
        {/* Strata curves */}
        <path
          d="M68 336 Q160 322 252 332 T432 328"
          stroke="#123D2B"
          strokeOpacity="0.22"
          strokeWidth="1"
        />
        <path
          d="M78 360 Q176 348 264 358 T422 354"
          stroke="#123D2B"
          strokeOpacity="0.18"
          strokeWidth="0.9"
          strokeDasharray="6 4"
        />
        {/* Horizon contour line */}
        <path
          d="M64 316 Q152 296 250 308 T436 306"
          stroke="#123D2B"
          strokeOpacity="0.52"
          strokeWidth="1.35"
        />
        {/* Moisture shading under root crown */}
        <ellipse cx="250" cy="336" rx="74" ry="26" fill={`url(#${ids.moistureShade})`} />

        {/* Pebbles and mineral specks */}
        <use href={`#${ids.pebbleDef}`} transform="translate(154 334) rotate(-8) scale(1.1)" />
        <use href={`#${ids.pebbleDef}`} transform="translate(332 328) rotate(12) scale(0.9)" />
        <use href={`#${ids.pebbleDef}`} transform="translate(198 358) rotate(5) scale(0.75)" />
        <use href={`#${ids.pebbleDef}`} transform="translate(296 364) rotate(-14) scale(0.85)" />
        <circle cx="174" cy="322" r="1.4" fill="#123D2B" fillOpacity="0.45" />
        <circle cx="316" cy="346" r="1.5" fill="#123D2B" fillOpacity="0.4" />
        <circle cx="228" cy="372" r="1.2" fill="#0A1F15" fillOpacity="0.42" />
      </motion.g>

      {/* 3-tier tapered branching roots + fine root hairs (clearly visible at 1x) */}
      <g strokeLinecap="round" strokeLinejoin="round">
        {/* Level 1: Primary taproot + main lateral anchors */}
        <motion.path
          d="M250 306 C250 326, 247 346, 244 374"
          stroke="#0A1F15"
          strokeWidth="2.1"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.6, delay: 0.65, ease: EASE_EDITORIAL }}
        />
        <motion.path
          d="M250 312 C232 324, 212 336, 188 358"
          stroke="#123D2B"
          strokeWidth="1.65"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.55, delay: 0.72, ease: EASE_EDITORIAL }}
        />
        <motion.path
          d="M250 315 C270 326, 290 340, 314 360"
          stroke="#123D2B"
          strokeWidth="1.6"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.55, delay: 0.76, ease: EASE_EDITORIAL }}
        />

        {/* Level 2: Secondary lateral branches */}
        <motion.path
          d="M220 328 C214 342, 206 354, 198 368"
          stroke="#123D2B"
          strokeOpacity="0.88"
          strokeWidth="1.15"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.45, delay: 0.88, ease: EASE_EDITORIAL }}
        />
        <motion.path
          d="M248 334 C236 346, 232 360, 224 374"
          stroke="#123D2B"
          strokeOpacity="0.85"
          strokeWidth="1.1"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.45, delay: 0.92, ease: EASE_EDITORIAL }}
        />
        <motion.path
          d="M248 338 C262 350, 270 362, 276 376"
          stroke="#123D2B"
          strokeOpacity="0.85"
          strokeWidth="1.1"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.45, delay: 0.95, ease: EASE_EDITORIAL }}
        />
        <motion.path
          d="M282 334 C290 346, 292 358, 296 368"
          stroke="#123D2B"
          strokeOpacity="0.82"
          strokeWidth="1.05"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.45, delay: 0.98, ease: EASE_EDITORIAL }}
        />

        {/* Level 3: Tertiary rootlets & fine hairs */}
        <motion.g
          stroke="#248A57"
          strokeOpacity="0.82"
          strokeWidth="0.75"
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 1.1, ease: EASE_EDITORIAL }}
        >
          <path d="M202 344 L188 346" />
          <path d="M196 350 L176 364" />
          <path d="M210 352 L212 368" />
          <path d="M234 358 L228 366" />
          <path d="M245 360 L254 372" />
          <path d="M266 358 L264 370" />
          <path d="M292 346 L308 348" />
          <path d="M302 352 L322 366" />
          <path d="M294 360 L300 374" />
        </motion.g>
      </g>
    </g>
  );
}

interface LeafSpec {
  id: string;
  pivotX: number;
  pivotY: number;
  rotateDeg: number;
  scale: number;
  fillUrl: string;
  halfShadeColor: string;
  swayOffset: number;
  delay: number;
}

function LeafNode({
  leaf,
  animateLive,
  reduced,
}: {
  leaf: LeafSpec;
  animateLive: boolean;
  reduced: boolean;
}) {
  return (
    <g transform={`translate(${leaf.pivotX}, ${leaf.pivotY}) rotate(${leaf.rotateDeg})`}>
      <motion.g
        initial={reduced ? { scale: leaf.scale, opacity: 1 } : { scale: 0.08, opacity: 0 }}
        animate={{ scale: leaf.scale, opacity: 1 }}
        transition={
          reduced
            ? { duration: 0 }
            : {
                duration: 0.48,
                delay: leaf.delay,
                ease: EASE_EDITORIAL,
              }
        }
        style={{ originX: 0, originY: 0 }}
      >
        <motion.g
          animate={
            animateLive
              ? {
                  rotate: [0, leaf.swayOffset, 0],
                }
              : { rotate: 0 }
          }
          transition={
            animateLive
              ? {
                  duration: 5.5 + Math.abs(leaf.swayOffset),
                  repeat: Infinity,
                  ease: "easeInOut",
                }
              : undefined
          }
          style={{ originX: 0, originY: 0 }}
        >
          {/* Asymmetric botanical leaf blade (0,0 -> tip 72,0) */}
          <path
            d="M0 0 C18 -24, 48 -24, 72 0 C50 22, 18 20, 0 0 Z"
            fill={leaf.fillUrl}
            stroke="#0A1F15"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Upper half subtle shadow tint for two-tone botanical depth */}
          <path
            d="M0 0 C18 -23, 48 -23, 72 0 L0 0 Z"
            fill={leaf.halfShadeColor}
            fillOpacity="0.22"
          />
          {/* Curved midrib */}
          <path
            d="M0 0 Q36 -2 68 0"
            stroke="#0A1F15"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
          {/* Side veins */}
          <path
            d="M18 -0.8 L32 -9 M34 -1.2 L47 -8.5 M50 -1 L59 -5.5"
            stroke="#0A1F15"
            strokeOpacity="0.58"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
          <path
            d="M21 0.8 L34 8.5 M38 1 L49 7.5 M53 0.6 L62 4.5"
            stroke="#0A1F15"
            strokeOpacity="0.58"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
        </motion.g>
      </motion.g>
    </g>
  );
}

function SpecimenPlant({
  ids,
  animateLive,
  reduced,
}: {
  ids: SpecimenIds;
  animateLive: boolean;
  reduced: boolean;
}) {
  const leaves: LeafSpec[] = [
    // Low-right small shade leaf
    {
      id: "l1",
      pivotX: 252,
      pivotY: 274,
      rotateDeg: -26,
      scale: 0.78,
      fillUrl: `url(#${ids.leafDarkGrad})`,
      halfShadeColor: "#0A1F15",
      swayOffset: 1.8,
      delay: 1.05,
    },
    // Mid-low left wide leaf
    {
      id: "l2",
      pivotX: 249,
      pivotY: 252,
      rotateDeg: -146,
      scale: 0.98,
      fillUrl: `url(#${ids.leafMidGrad})`,
      halfShadeColor: "#123D2B",
      swayOffset: -2.2,
      delay: 1.15,
    },
    // Mid-right broad emerald leaf
    {
      id: "l3",
      pivotX: 252,
      pivotY: 224,
      rotateDeg: -32,
      scale: 1.08,
      fillUrl: `url(#${ids.leafMidGrad})`,
      halfShadeColor: "#123D2B",
      swayOffset: 2.3,
      delay: 1.24,
    },
    // Accent bright lime leaf reaching upper-left
    {
      id: "l4",
      pivotX: 248,
      pivotY: 192,
      rotateDeg: -136,
      scale: 1.06,
      fillUrl: `url(#${ids.leafLimeGrad})`,
      halfShadeColor: "#248A57",
      swayOffset: -2.4,
      delay: 1.33,
    },
    // Upper-right leaf
    {
      id: "l5",
      pivotX: 251,
      pivotY: 158,
      rotateDeg: -42,
      scale: 0.92,
      fillUrl: `url(#${ids.leafDarkGrad})`,
      halfShadeColor: "#0A1F15",
      swayOffset: 2.0,
      delay: 1.42,
    },
    // Upper-left young leaf near bud
    {
      id: "l6",
      pivotX: 250,
      pivotY: 132,
      rotateDeg: -124,
      scale: 0.72,
      fillUrl: `url(#${ids.leafMidGrad})`,
      halfShadeColor: "#248A57",
      swayOffset: -1.6,
      delay: 1.5,
    },
    // High-right small shoot leaf
    {
      id: "l7",
      pivotX: 252,
      pivotY: 112,
      rotateDeg: -58,
      scale: 0.56,
      fillUrl: `url(#${ids.leafLimeGrad})`,
      halfShadeColor: "#248A57",
      swayOffset: 1.5,
      delay: 1.58,
    },
  ];

  return (
    <motion.g
      animate={animateLive ? { rotate: [0, 1.15, -0.7, 0] } : { rotate: 0 }}
      transition={
        animateLive
          ? { duration: 7.4, repeat: Infinity, ease: "easeInOut" }
          : undefined
      }
      style={{ originX: "250px", originY: "308px" }}
    >
      {/* Gently tapered S-curve main botanical stem */}
      <motion.path
        d="M250 308 C249 272, 248 228, 250 186 C251 150, 251 116, 252 92"
        stroke="#0A1F15"
        strokeWidth="2.6"
        strokeLinecap="round"
        initial={reduced ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.75, delay: 0.75, ease: EASE_EDITORIAL }}
      />
      <motion.path
        d="M250 308 C249 272, 248 228, 250 186"
        stroke="#123D2B"
        strokeWidth="3.2"
        strokeOpacity="0.35"
        strokeLinecap="round"
        initial={reduced ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.7, delay: 0.75, ease: EASE_EDITORIAL }}
      />

      {leaves.map((leaf) => (
        <LeafNode
          key={leaf.id}
          leaf={leaf}
          animateLive={animateLive}
          reduced={reduced}
        />
      ))}

      {/* Apical lime bud + subtle halo */}
      <motion.g
        initial={reduced ? false : { scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.45, delay: 1.62, ease: EASE_EDITORIAL }}
        style={{ originX: "252px", originY: "84px" }}
      >
        <circle cx="252" cy="76" r="24" fill={`url(#${ids.budGlow})`} />
        <path
          d="M252 92 C243 82, 244 64, 253 56 C261 64, 260 82, 252 92 Z"
          fill="#C5E86C"
          stroke="#0A1F15"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M252.5 89 L253 60" stroke="#123D2B" strokeWidth="1" strokeLinecap="round" />
      </motion.g>
    </motion.g>
  );
}

function SpecimenCallouts({ reduced }: { reduced: boolean }) {
  return (
    <motion.g
      className="hidden sm:block"
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.55, delay: 1.65, ease: EASE_EDITORIAL }}
    >
      {/* 03 NEW GROWTH -> top-right clear margin */}
      <motion.path
        d="M378 62 H334 L264 74"
        stroke="#123D2B"
        strokeOpacity="0.65"
        strokeWidth="0.95"
        fill="none"
        initial={reduced ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.5, delay: 1.7, ease: EASE_EDITORIAL }}
      />
      <circle cx="264" cy="74" r="2.2" fill="#C5E86C" stroke="#0A1F15" strokeWidth="1" />
      <text
        x="384"
        y="65"
        fill="#123D2B"
        fontSize="11"
        fontWeight="600"
        fontFamily="var(--font-jetbrains-mono), monospace"
        letterSpacing="0.06em"
      >
        03 NEW GROWTH
      </text>

      {/* 02 FOLIAGE -> upper-left clear margin */}
      <motion.path
        d="M90 64 H134 L212 156"
        stroke="#123D2B"
        strokeOpacity="0.65"
        strokeWidth="0.95"
        fill="none"
        initial={reduced ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.5, delay: 1.78, ease: EASE_EDITORIAL }}
      />
      <circle cx="212" cy="156" r="2.4" fill="#248A57" stroke="#0A1F15" strokeWidth="1" />
      <text
        x="10"
        y="67"
        fill="#123D2B"
        fontSize="11"
        fontWeight="600"
        fontFamily="var(--font-jetbrains-mono), monospace"
        letterSpacing="0.06em"
      >
        02 FOLIAGE
      </text>

      {/* 01 ROOT ZONE -> lower-left clear margin */}
      <motion.path
        d="M104 350 H148 L206 334"
        stroke="#123D2B"
        strokeOpacity="0.65"
        strokeWidth="0.95"
        fill="none"
        initial={reduced ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.5, delay: 1.86, ease: EASE_EDITORIAL }}
      />
      <circle cx="206" cy="334" r="2.2" fill="#FCFCF5" stroke="#0A1F15" strokeWidth="1" />
      <text
        x="10"
        y="353"
        fill="#123D2B"
        fontSize="11"
        fontWeight="600"
        fontFamily="var(--font-jetbrains-mono), monospace"
        letterSpacing="0.06em"
      >
        01 ROOT ZONE
      </text>
    </motion.g>
  );
}

/**
 * Showpiece Hero "Biosphere Specimen":
 * Clean glass sphere with crisp specular highlights, three-tier branching roots,
 * soil strata, 7 asymmetric botanical leaves + apical lime bud, callout labels,
 * depth graticules, desktop pointer parallax + orbiting seeds, and strict reduced-motion/mobile gating.
 */
export function BiosphereSpecimen() {
  const plateRef = useRef<HTMLElement>(null);
  const rawUid = useId().replace(/:/g, "");
  const ids: SpecimenIds = {
    glassFill: `${rawUid}-glass`,
    rimHighlight: `${rawUid}-rim`,
    emeraldCaustic: `${rawUid}-caustic`,
    budGlow: `${rawUid}-bud`,
    soilFill: `${rawUid}-soil`,
    moistureShade: `${rawUid}-moist`,
    contactShadow: `${rawUid}-shadow`,
    contactReflection: `${rawUid}-reflect`,
    globeClip: `${rawUid}-clip`,
    leafDarkGrad: `${rawUid}-ldark`,
    leafMidGrad: `${rawUid}-lmid`,
    leafLimeGrad: `${rawUid}-llime`,
    pebbleDef: `${rawUid}-peb`,
  };

  const { reducedMotion: reduced, shouldSimplifyMotion } = useDevicePerformance();
  const tabVisible = useTabVisible();
  const inView = useInView(plateRef, { amount: 0.15 });
  const animateLive = !shouldSimplifyMotion && tabVisible && inView;
  const allowDesktopEffects = !shouldSimplifyMotion;

  // Desktop fine-pointer 3D tilt (up to 8 deg) + multi-plane parallax
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const smoothX = useSpring(rawX, { stiffness: 120, damping: 22, mass: 0.6 });
  const smoothY = useSpring(rawY, { stiffness: 120, damping: 22, mass: 0.6 });
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-8, 8]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [8, -8]);
  const gridShiftX = useTransform(smoothX, [-0.5, 0.5], [-9, 9]);
  const gridShiftY = useTransform(smoothY, [-0.5, 0.5], [-6, 6]);
  const plantShiftX = useTransform(smoothX, [-0.5, 0.5], [9, -9]);
  const plantShiftY = useTransform(smoothY, [-0.5, 0.5], [7, -7]);

  // Subtle hero scroll parallax (desktop only)
  const { scrollYProgress } = useScroll({
    target: plateRef,
    offset: ["start start", "end start"],
  });
  const scrollY = useTransform(scrollYProgress, [0, 1], [0, 26]);
  const scrollScale = useTransform(scrollYProgress, [0, 1], [1, 0.965]);

  // Typewriter caption synced cleanly after mount
  const [typedLen, setTypedLen] = useState(CAPTION_TEXT.length);
  useEffect(() => {
    if (reduced) return;
    let idx = 0;
    let intervalId: ReturnType<typeof setInterval> | null = null;
    const starter = setTimeout(() => {
      setTypedLen(0);
      intervalId = setInterval(() => {
        idx += 1;
        setTypedLen(idx);
        if (idx >= CAPTION_TEXT.length && intervalId) clearInterval(intervalId);
      }, 26);
    }, 100);
    return () => {
      clearTimeout(starter);
      if (intervalId) clearInterval(intervalId);
    };
  }, [reduced]);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!allowDesktopEffects || e.pointerType !== "mouse" || !plateRef.current) return;
    const rect = plateRef.current.getBoundingClientRect();
    rawX.set((e.clientX - rect.left) / rect.width - 0.5);
    rawY.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  function handlePointerLeave() {
    rawX.set(0);
    rawY.set(0);
  }

  return (
    <figure
      ref={plateRef}
      role="img"
      aria-label="Biosphere specimen illustration: clear glass globe enclosing layered soil, three-tier branching roots, and an asymmetric green and lime sapling"
      className="relative w-full max-w-[520px] mx-auto select-none"
      style={{ contain: "layout paint" }}
    >
      <motion.div
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={
          allowDesktopEffects
            ? {
                y: scrollY,
                scale: scrollScale,
                perspective: 900,
              }
            : undefined
        }
      >
        <motion.div
          style={
            allowDesktopEffects
              ? {
                  rotateX,
                  rotateY,
                  transformStyle: "preserve-3d",
                  willChange: "transform",
                }
              : undefined
          }
          className="relative border border-ink/25 bg-mint/65 p-3 sm:p-5 overflow-hidden"
        >
          {/* Corner crop marks */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 left-2 h-3.5 w-3.5 border-t-[1.5px] border-l-[1.5px] border-ink"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 right-2 h-3.5 w-3.5 border-t-[1.5px] border-r-[1.5px] border-ink"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 left-2 h-3.5 w-3.5 border-b-[1.5px] border-l-[1.5px] border-ink"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 right-2 h-3.5 w-3.5 border-b-[1.5px] border-r-[1.5px] border-ink"
          />

          {/* Rare subtle scan shimmer on desktop */}
          {animateLive && (
            <motion.div
              aria-hidden="true"
              initial={{ y: "-120%", opacity: 0 }}
              animate={{ y: ["-120%", "220%", "220%"], opacity: [0, 0.28, 0] }}
              transition={{ duration: 9.5, repeat: Infinity, ease: "easeInOut" }}
              className="pointer-events-none absolute inset-x-4 h-px bg-gradient-to-r from-transparent via-lime to-transparent"
            />
          )}

          <div className="relative aspect-[500/448] w-full">
            <svg
              viewBox="0 0 500 448"
              className="w-full h-full block"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <SpecimenDefs ids={ids} />

              {/* Soft contact shadow + lime reflection under the globe */}
              <ellipse cx="250" cy="414" rx="146" ry="15" fill={`url(#${ids.contactShadow})`} />
              <ellipse cx="250" cy="411" rx="82" ry="7" fill={`url(#${ids.contactReflection})`} />

              {/* Tier C: Subtle outer dashed orbit + 2 depth-faded orbiting seeds on desktop */}
              <circle
                cx="250"
                cy="214"
                r="190"
                stroke="#123D2B"
                strokeOpacity="0.16"
                strokeWidth="0.95"
                strokeDasharray="4 6"
              />
              {animateLive && (
                <motion.g
                  animate={{ rotate: 360 }}
                  transition={{ duration: 48, repeat: Infinity, ease: "linear" }}
                  style={{ originX: "250px", originY: "214px" }}
                >
                  <g transform="translate(250, 24)">
                    <path
                      d="M-6 0 C-2 -5, 6 -4, 8 1 C4 5, -3 5, -6 0 Z"
                      fill="#C5E86C"
                      stroke="#0A1F15"
                      strokeWidth="1.2"
                    />
                  </g>
                  <g transform="translate(250, 404) scale(0.85)" opacity="0.65">
                    <path
                      d="M-5 0 C-1 -4, 5 -3, 7 1 C3 4, -2 4, -5 0 Z"
                      fill="#248A57"
                      stroke="#0A1F15"
                      strokeWidth="1.1"
                    />
                  </g>
                </motion.g>
              )}

              {/* Light cool glass base fill + subtle interior emerald caustic */}
              <circle cx="250" cy="214" r="182" fill={`url(#${ids.glassFill})`} />
              <circle cx="250" cy="214" r="182" fill={`url(#${ids.emeraldCaustic})`} />

              {/* Clipped interior specimen elements */}
              <g clipPath={`url(#${ids.globeClip})`}>
                <motion.g style={allowDesktopEffects ? { x: gridShiftX, y: gridShiftY } : undefined}>
                  <SpecimenBackGrid reduced={reduced} />
                </motion.g>

                <SpecimenSoilAndRoots ids={ids} reduced={reduced} />

                <motion.g style={allowDesktopEffects ? { x: plantShiftX, y: plantShiftY } : undefined}>
                  <SpecimenPlant ids={ids} animateLive={animateLive} reduced={reduced} />
                </motion.g>

                {/* Faint inner floating seeds (desktop live only) */}
                {animateLive && (
                  <g fill="#C5E86C" stroke="#123D2B" strokeWidth="0.8">
                    <motion.circle
                      cx="154"
                      cy="196"
                      r="2.4"
                      animate={{ y: [0, -28, 0], opacity: [0.25, 0.85, 0.25] }}
                      transition={{ duration: 6.8, repeat: Infinity, ease: "easeInOut" }}
                    />
                    <motion.circle
                      cx="336"
                      cy="218"
                      r="2"
                      animate={{ y: [0, -22, 0], opacity: [0.2, 0.75, 0.2] }}
                      transition={{ duration: 8.2, repeat: Infinity, ease: "easeInOut", delay: 1.4 }}
                    />
                  </g>
                )}

                {/* Glass upper-left specular arcs & soft rim glow */}
                <path
                  d="M78 214 A172 172 0 0 1 250 42"
                  stroke={`url(#${ids.rimHighlight})`}
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <motion.path
                  d="M112 130 C138 82, 186 52, 242 48"
                  stroke="#FCFCF5"
                  strokeWidth="5"
                  strokeLinecap="round"
                  animate={animateLive ? { opacity: [0.72, 0.96, 0.72] } : { opacity: 0.88 }}
                  transition={animateLive ? { duration: 6.5, repeat: Infinity, ease: "easeInOut" } : undefined}
                />
                <path
                  d="M89 178 C92 162, 98 148, 104 139"
                  stroke="#FCFCF5"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeOpacity="0.72"
                />
              </g>

              {/* Outer hand-drawn weighted ink rim */}
              <motion.circle
                cx="250"
                cy="214"
                r="182"
                stroke="#123D2B"
                strokeWidth="1.85"
                initial={reduced ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.75, ease: EASE_EDITORIAL }}
              />
              <path
                d="M112 332 A182 182 0 0 0 388 332"
                stroke="#0A1F15"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeOpacity="0.65"
              />

              {/* Tier B5: Fine leader lines + mono callout labels (>=480px) */}
              <SpecimenCallouts reduced={reduced} />
            </svg>
          </div>
        </motion.div>
      </motion.div>

      {/* >= 16px clear vertical space above specimen caption row */}
      <figcaption className="pt-4 px-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-widest text-charcoal">
        <span>{reduced ? CAPTION_TEXT : CAPTION_TEXT.slice(0, typedLen)}</span>
        <span className="tabular-nums text-forest font-medium">
          31°13&apos;14&quot;N · 75°33&apos;36&quot;E
        </span>
      </figcaption>
    </figure>
  );
}
