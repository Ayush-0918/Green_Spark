"use client";

import { useEffect, useRef, useState } from "react";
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

/**
 * Showpiece Hero "Biosphere Specimen":
 * Glass sphere with directional upper-left lighting, layered depth graticule,
 * tapered multi-tone botanical specimen with midribs/veins/root hairs,
 * spring-smoothed 3D pointer tilt (±8deg), scroll parallax, entrance draw sequence,
 * and visibility-aware ambient loops. Completely static under prefers-reduced-motion.
 */
export function HeroBotanicalGlobe() {
  const plateRef = useRef<HTMLDivElement>(null);
  const { reducedMotion: reduced, shouldSimplifyMotion } = useDevicePerformance();
  const tabVisible = useTabVisible();
  const inView = useInView(plateRef, { amount: 0.15 });
  const animateLive = !shouldSimplifyMotion && tabVisible && inView;
  const allowPointerTilt = !shouldSimplifyMotion;

  // Pointer 3D tilt & multi-plane parallax springs (no jitter)
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const smoothX = useSpring(rawX, { stiffness: 120, damping: 20, mass: 0.6 });
  const smoothY = useSpring(rawY, { stiffness: 120, damping: 20, mass: 0.6 });

  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-8, 8]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [8, -8]);
  const gridShiftX = useTransform(smoothX, [-0.5, 0.5], [-10, 10]);
  const gridShiftY = useTransform(smoothY, [-0.5, 0.5], [-7, 7]);
  const plantShiftX = useTransform(smoothX, [-0.5, 0.5], [10, -10]);
  const plantShiftY = useTransform(smoothY, [-0.5, 0.5], [8, -8]);
  const pollenShiftX = useTransform(smoothX, [-0.5, 0.5], [16, -16]);
  const pollenShiftY = useTransform(smoothY, [-0.5, 0.5], [14, -14]);

  // Subtle hero scroll parallax
  const { scrollYProgress } = useScroll({
    target: plateRef,
    offset: ["start start", "end start"],
  });
  const scrollY = useTransform(scrollYProgress, [0, 1], [0, 32]);
  const scrollScale = useTransform(scrollYProgress, [0, 1], [1, 0.96]);

  // Typewriter reveal + subtle coordinate micro-tick
  const [typedLen, setTypedLen] = useState(CAPTION_TEXT.length);
  const [coordTick, setCoordTick] = useState(0);

  useEffect(() => {
    if (reduced) return;
    let idx = 0;
    let intervalId: ReturnType<typeof setInterval> | null = null;
    const starter = setTimeout(() => {
      setTypedLen(0);
      intervalId = setInterval(() => {
        idx += 1;
        setTypedLen(idx);
        if (idx >= CAPTION_TEXT.length && intervalId) {
          clearInterval(intervalId);
        }
      }, 28);
    }, 120);
    return () => {
      clearTimeout(starter);
      if (intervalId) clearInterval(intervalId);
    };
  }, [reduced]);

  useEffect(() => {
    if (!animateLive) return;
    const id = setInterval(() => {
      setCoordTick((t) => (t + 1) % 60);
    }, 1800);
    return () => clearInterval(id);
  }, [animateLive]);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!allowPointerTilt || !plateRef.current) return;
    const rect = plateRef.current.getBoundingClientRect();
    rawX.set((e.clientX - rect.left) / rect.width - 0.5);
    rawY.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  function handlePointerLeave() {
    rawX.set(0);
    rawY.set(0);
  }

  const latSeconds = String(14 + (coordTick % 5)).padStart(2, "0");
  const lonSeconds = String(36 + (coordTick % 4)).padStart(2, "0");

  return (
    <motion.div
      ref={plateRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={
        reduced
          ? undefined
          : {
              y: scrollY,
              scale: scrollScale,
              perspective: 900,
            }
      }
      className="relative w-full max-w-[490px] mx-auto select-none"
      aria-hidden="true"
    >
      {/* Framed specimen plate with generous clear margin around caption */}
      <motion.div
        style={
          allowPointerTilt
            ? {
                rotateX,
                rotateY,
                transformStyle: "preserve-3d",
              }
            : undefined
        }
        className="relative border border-ink/25 bg-mint/75 p-4 sm:p-6"
      >
        {/* Animated corner crop marks */}
        <motion.span
          initial={reduced ? false : { opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.1, ease: EASE_EDITORIAL }}
          className="pointer-events-none absolute top-2 left-2 h-4 w-4 border-t-[1.5px] border-l-[1.5px] border-ink"
        />
        <motion.span
          initial={reduced ? false : { opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.15, ease: EASE_EDITORIAL }}
          className="pointer-events-none absolute top-2 right-2 h-4 w-4 border-t-[1.5px] border-r-[1.5px] border-ink"
        />
        <motion.span
          initial={reduced ? false : { opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.2, ease: EASE_EDITORIAL }}
          className="pointer-events-none absolute bottom-2 left-2 h-4 w-4 border-b-[1.5px] border-l-[1.5px] border-ink"
        />
        <motion.span
          initial={reduced ? false : { opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.25, ease: EASE_EDITORIAL }}
          className="pointer-events-none absolute bottom-2 right-2 h-4 w-4 border-b-[1.5px] border-r-[1.5px] border-ink"
        />

        <svg
          viewBox="0 0 460 460"
          className="w-full h-auto block"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Directional upper-left glass lighting */}
            <radialGradient id="glassSphereFill" cx="34%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#FCFCF5" stopOpacity="0.92" />
              <stop offset="42%" stopColor="#DDEBDD" stopOpacity="0.58" />
              <stop offset="82%" stopColor="#248A57" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#123D2B" stopOpacity="0.28" />
            </radialGradient>

            {/* Restrained botanical lime backlight inside sphere */}
            <radialGradient id="limeInnerGlow" cx="48%" cy="46%" r="44%">
              <stop offset="0%" stopColor="#C5E86C" stopOpacity="0.34" />
              <stop offset="65%" stopColor="#DDEBDD" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#DDEBDD" stopOpacity="0" />
            </radialGradient>

            {/* Lower-right inner crescent shadow */}
            <radialGradient id="innerRimShadow" cx="68%" cy="72%" r="62%">
              <stop offset="55%" stopColor="#123D2B" stopOpacity="0" />
              <stop offset="100%" stopColor="#0A1F15" stopOpacity="0.22" />
            </radialGradient>

            {/* Soft contact shadow ellipse */}
            <radialGradient id="contactShadow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#0A1F15" stopOpacity="0.22" />
              <stop offset="65%" stopColor="#123D2B" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#123D2B" stopOpacity="0" />
            </radialGradient>

            <clipPath id="globeClip">
              <circle cx="230" cy="222" r="154" />
            </clipPath>
          </defs>

          {/* Soft ground contact shadow beneath sphere */}
          <ellipse cx="230" cy="404" rx="122" ry="15" fill="url(#contactShadow)" />

          {/* Outer dashed orbital ring + slow traveling dots */}
          <circle
            cx="230"
            cy="222"
            r="196"
            stroke="#0A1F15"
            strokeOpacity="0.15"
            strokeWidth="1"
            strokeDasharray="3 7"
          />
          <circle
            cx="230"
            cy="222"
            r="176"
            stroke="#123D2B"
            strokeOpacity="0.24"
            strokeWidth="1"
            strokeDasharray="7 5"
          />

          <motion.g
            animate={animateLive ? { rotate: 360 } : { rotate: 0 }}
            transition={
              animateLive
                ? { duration: 42, repeat: Infinity, ease: "linear" }
                : { duration: 0 }
            }
            style={{ originX: "230px", originY: "222px" }}
          >
            <circle cx="230" cy="26" r="4" fill="#248A57" stroke="#0A1F15" strokeWidth="1.2" />
            <circle cx="230" cy="418" r="3" fill="#C5E86C" stroke="#0A1F15" strokeWidth="1.2" />
          </motion.g>

          <motion.g
            animate={animateLive ? { rotate: -360 } : { rotate: 0 }}
            transition={
              animateLive
                ? { duration: 56, repeat: Infinity, ease: "linear" }
                : { duration: 0 }
            }
            style={{ originX: "230px", originY: "222px" }}
          >
            <circle cx="54" cy="222" r="3.5" fill="#FCFCF5" stroke="#0A1F15" strokeWidth="1.3" />
            <circle cx="406" cy="222" r="2.5" fill="#123D2B" />
          </motion.g>

          {/* Glass sphere base + restrained lime ambient glow */}
          <circle cx="230" cy="222" r="154" fill="url(#glassSphereFill)" />
          <circle cx="230" cy="222" r="140" fill="url(#limeInnerGlow)" />

          {/* Clipped interior: depth-faded lat/long graticules + botanical specimen + soil horizon */}
          <g clipPath="url(#globeClip)">
            {/* Depth-faded lat/long lines shifting with pointer */}
            <motion.g
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.65, delay: 0.35, ease: EASE_EDITORIAL }}
              style={reduced ? undefined : { x: gridShiftX, y: gridShiftY }}
            >
              <ellipse cx="230" cy="222" rx="54" ry="154" stroke="#123D2B" strokeOpacity="0.34" strokeWidth="1.1" />
              <ellipse cx="230" cy="222" rx="108" ry="154" stroke="#123D2B" strokeOpacity="0.18" strokeWidth="1" />
              <ellipse cx="230" cy="222" rx="154" ry="46" stroke="#123D2B" strokeOpacity="0.32" strokeWidth="1.1" />
              <ellipse cx="230" cy="222" rx="154" ry="102" stroke="#123D2B" strokeOpacity="0.16" strokeWidth="1" />
              <line x1="76" y1="222" x2="384" y2="222" stroke="#0A1F15" strokeOpacity="0.22" strokeWidth="1" />
              <line x1="230" y1="68" x2="230" y2="376" stroke="#0A1F15" strokeOpacity="0.22" strokeWidth="1" />
            </motion.g>

            {/* Lower soil/substrate contour horizon inside glass globe */}
            <path
              d="M72 308 Q150 288 230 302 T388 300 L388 386 L72 386 Z"
              fill="#123D2B"
              fillOpacity="0.1"
            />
            <path
              d="M76 306 Q152 288 230 302 T384 300"
              stroke="#123D2B"
              strokeOpacity="0.45"
              strokeWidth="1.35"
            />

            {/* Plant + Roots layer with subtle parallax + wind sway */}
            <motion.g
              style={reduced ? undefined : { x: plantShiftX, y: plantShiftY }}
            >
              {/* Root system inside lower hemisphere + fine root hairs */}
              <g strokeLinecap="round">
                <motion.path
                  d="M230 302 C228 320, 214 338, 194 352"
                  stroke="#123D2B"
                  strokeWidth="1.6"
                  initial={reduced ? false : { pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.7, delay: 0.55, ease: EASE_EDITORIAL }}
                />
                <motion.path
                  d="M230 302 C234 324, 248 340, 270 356"
                  stroke="#123D2B"
                  strokeWidth="1.5"
                  initial={reduced ? false : { pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.7, delay: 0.6, ease: EASE_EDITORIAL }}
                />
                <motion.path
                  d="M230 304 C229 330, 232 346, 228 368"
                  stroke="#0A1F15"
                  strokeWidth="1.8"
                  initial={reduced ? false : { pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.65, delay: 0.5, ease: EASE_EDITORIAL }}
                />
                {/* Fine root hairs */}
                <path d="M214 332 L202 328" stroke="#248A57" strokeWidth="1" strokeOpacity="0.75" />
                <path d="M206 344 L192 345" stroke="#248A57" strokeWidth="0.9" strokeOpacity="0.7" />
                <path d="M246 330 L262 328" stroke="#248A57" strokeWidth="1" strokeOpacity="0.75" />
                <path d="M256 344 L272 344" stroke="#248A57" strokeWidth="0.9" strokeOpacity="0.7" />
                <path d="M230 340 L218 352" stroke="#123D2B" strokeWidth="0.95" strokeOpacity="0.65" />
                <path d="M231 348 L244 360" stroke="#123D2B" strokeWidth="0.95" strokeOpacity="0.65" />
              </g>

              {/* Swaying upper plant assembly */}
              <motion.g
                animate={animateLive ? { rotate: [-1.2, 1.4, -1.2] } : { rotate: 0 }}
                transition={
                  animateLive
                    ? { duration: 6.5, repeat: Infinity, ease: "easeInOut" }
                    : { duration: 0 }
                }
                style={{ originX: "230px", originY: "302px" }}
              >
                {/* Tapered organic stem (outer contour + central vascular stroke) */}
                <motion.path
                  d="M230 302 C229 252, 227 194, 233 118"
                  stroke="#0A1F15"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  initial={reduced ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.85, delay: 0.55, ease: EASE_EDITORIAL }}
                />
                <motion.path
                  d="M229 302 C228 272, 227 242, 229 216"
                  stroke="#123D2B"
                  strokeWidth="3.6"
                  strokeOpacity="0.32"
                  strokeLinecap="round"
                  initial={reduced ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.75, delay: 0.55, ease: EASE_EDITORIAL }}
                />

                {/* Leaf 1 (Lower-left, deep sage-emerald) */}
                <motion.g
                  initial={reduced ? false : { scale: 0.2, opacity: 0 }}
                  animate={
                    animateLive
                      ? { scale: 1, opacity: 1, rotate: [0, -1.8, 0] }
                      : { scale: 1, opacity: 1 }
                  }
                  transition={
                    animateLive
                      ? {
                          scale: { duration: 0.55, delay: 0.78, ease: EASE_EDITORIAL },
                          opacity: { duration: 0.4, delay: 0.78 },
                          rotate: { duration: 5.2, repeat: Infinity, ease: "easeInOut" },
                        }
                      : { duration: 0 }
                  }
                  style={{ originX: "229px", originY: "268px" }}
                >
                  <path
                    d="M229 268 C184 265, 146 238, 142 198 C182 196, 218 224, 229 268 Z"
                    fill="#248A57"
                    fillOpacity="0.28"
                    stroke="#0A1F15"
                    strokeWidth="1.55"
                  />
                  <path d="M228 266 C198 242, 170 220, 147 202" stroke="#123D2B" strokeWidth="1.3" />
                  <path d="M204 246 L201 221" stroke="#123D2B" strokeWidth="1" />
                  <path d="M184 230 L182 210" stroke="#123D2B" strokeWidth="0.95" />
                  <path d="M196 240 L170 242" stroke="#123D2B" strokeWidth="0.95" />
                </motion.g>

                {/* Leaf 2 (Lower-right, deep forest tone) */}
                <motion.g
                  initial={reduced ? false : { scale: 0.2, opacity: 0 }}
                  animate={
                    animateLive
                      ? { scale: 1, opacity: 1, rotate: [0, 1.6, 0] }
                      : { scale: 1, opacity: 1 }
                  }
                  transition={
                    animateLive
                      ? {
                          scale: { duration: 0.55, delay: 0.86, ease: EASE_EDITORIAL },
                          opacity: { duration: 0.4, delay: 0.86 },
                          rotate: { duration: 5.8, repeat: Infinity, ease: "easeInOut", delay: 0.5 },
                        }
                      : { duration: 0 }
                  }
                  style={{ originX: "229px", originY: "252px" }}
                >
                  <path
                    d="M229 252 C272 248, 306 220, 308 182 C268 182, 238 210, 229 252 Z"
                    fill="#123D2B"
                    fillOpacity="0.22"
                    stroke="#0A1F15"
                    strokeWidth="1.55"
                  />
                  <path d="M230 250 C258 228, 284 206, 303 186" stroke="#123D2B" strokeWidth="1.3" />
                  <path d="M254 231 L256 208" stroke="#123D2B" strokeWidth="1" />
                  <path d="M274 214 L276 196" stroke="#123D2B" strokeWidth="0.95" />
                  <path d="M264 224 L288 225" stroke="#123D2B" strokeWidth="0.95" />
                </motion.g>

                {/* Leaf 3 (Mid-left, HERO LIME ACCENT LEAF) */}
                <motion.g
                  initial={reduced ? false : { scale: 0.2, opacity: 0 }}
                  animate={
                    animateLive
                      ? { scale: 1, opacity: 1, rotate: [0, -2.1, 0] }
                      : { scale: 1, opacity: 1 }
                  }
                  transition={
                    animateLive
                      ? {
                          scale: { duration: 0.55, delay: 0.94, ease: EASE_EDITORIAL },
                          opacity: { duration: 0.4, delay: 0.94 },
                          rotate: { duration: 4.8, repeat: Infinity, ease: "easeInOut", delay: 0.9 },
                        }
                      : { duration: 0 }
                  }
                  style={{ originX: "229px", originY: "208px" }}
                >
                  <path
                    d="M229 208 C184 200, 152 168, 156 128 C194 134, 220 166, 229 208 Z"
                    fill="#C5E86C"
                    fillOpacity="0.88"
                    stroke="#0A1F15"
                    strokeWidth="1.6"
                  />
                  <path d="M228 206 C202 182, 178 158, 160 134" stroke="#123D2B" strokeWidth="1.3" />
                  <path d="M204 184 L204 160" stroke="#123D2B" strokeWidth="1" />
                  <path d="M186 166 L186 146" stroke="#123D2B" strokeWidth="0.95" />
                  <path d="M196 178 L174 176" stroke="#123D2B" strokeWidth="0.95" />
                </motion.g>

                {/* Leaf 4 (Mid-right, bright mint-sage) */}
                <motion.g
                  initial={reduced ? false : { scale: 0.2, opacity: 0 }}
                  animate={
                    animateLive
                      ? { scale: 1, opacity: 1, rotate: [0, 1.9, 0] }
                      : { scale: 1, opacity: 1 }
                  }
                  transition={
                    animateLive
                      ? {
                          scale: { duration: 0.55, delay: 1.02, ease: EASE_EDITORIAL },
                          opacity: { duration: 0.4, delay: 1.02 },
                          rotate: { duration: 6.1, repeat: Infinity, ease: "easeInOut", delay: 0.3 },
                        }
                      : { duration: 0 }
                  }
                  style={{ originX: "230px", originY: "184px" }}
                >
                  <path
                    d="M230 184 C272 174, 304 142, 298 106 C262 114, 236 144, 230 184 Z"
                    fill="#DDEBDD"
                    stroke="#0A1F15"
                    strokeWidth="1.5"
                  />
                  <path d="M231 182 C256 158, 278 134, 293 112" stroke="#123D2B" strokeWidth="1.25" />
                  <path d="M254 160 L255 138" stroke="#123D2B" strokeWidth="0.95" />
                  <path d="M272 142 L272 124" stroke="#123D2B" strokeWidth="0.9" />
                </motion.g>

                {/* Leaf 5 (Upper-left small stipule leaf) */}
                <motion.g
                  initial={reduced ? false : { scale: 0.2, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.5, delay: 1.1, ease: EASE_EDITORIAL }}
                  style={{ originX: "231px", originY: "148px" }}
                >
                  <path
                    d="M231 148 C206 140, 192 120, 198 98 C218 106, 229 124, 231 148 Z"
                    fill="#248A57"
                    fillOpacity="0.34"
                    stroke="#0A1F15"
                    strokeWidth="1.4"
                  />
                  <path d="M230 146 C218 132, 206 116, 200 102" stroke="#123D2B" strokeWidth="1.1" />
                </motion.g>

                {/* Crown unfurling bud */}
                <motion.g
                  initial={reduced ? false : { scale: 0.1, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.5, delay: 1.18, type: "spring", stiffness: 180, damping: 16 }}
                  style={{ originX: "233px", originY: "118px" }}
                >
                  <path
                    d="M233 118 C218 102, 224 80, 240 74 C252 88, 248 108, 233 118 Z"
                    fill="#C5E86C"
                    stroke="#0A1F15"
                    strokeWidth="1.5"
                  />
                  <path d="M234 116 C236 102, 238 88, 240 79" stroke="#123D2B" strokeWidth="1.15" />
                </motion.g>
              </motion.g>
            </motion.g>

            {/* Drifting pollen / seed motes inside sphere */}
            <motion.g style={reduced ? undefined : { x: pollenShiftX, y: pollenShiftY }}>
              <motion.circle
                cx="172"
                cy="252"
                r="2.2"
                fill="#C5E86C"
                stroke="#0A1F15"
                strokeWidth="0.9"
                animate={animateLive ? { y: [-4, -18, -4], opacity: [0.4, 1, 0.4] } : undefined}
                transition={animateLive ? { duration: 5.5, repeat: Infinity, ease: "easeInOut" } : undefined}
              />
              <motion.circle
                cx="288"
                cy="236"
                r="1.8"
                fill="#248A57"
                animate={animateLive ? { y: [0, -14, 0], opacity: [0.35, 0.9, 0.35] } : undefined}
                transition={animateLive ? { duration: 6.4, repeat: Infinity, ease: "easeInOut", delay: 1.2 } : undefined}
              />
              <motion.circle
                cx="252"
                cy="146"
                r="1.6"
                fill="#FCFCF5"
                stroke="#123D2B"
                strokeWidth="0.8"
                animate={animateLive ? { y: [2, -12, 2], opacity: [0.5, 1, 0.5] } : undefined}
                transition={animateLive ? { duration: 4.9, repeat: Infinity, ease: "easeInOut", delay: 0.6 } : undefined}
              />
            </motion.g>

            {/* Lower-right inner shadow + upper-left specular highlight arc */}
            <circle cx="230" cy="222" r="154" fill="url(#innerRimShadow)" />
            <motion.path
              d="M114 148 C134 108, 178 82, 224 80"
              stroke="#FCFCF5"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeOpacity="0.82"
              animate={animateLive ? { opacity: [0.65, 0.95, 0.65] } : { opacity: 0.8 }}
              transition={animateLive ? { duration: 7, repeat: Infinity, ease: "easeInOut" } : undefined}
            />
            <path
              d="M96 184 C98 172, 102 162, 106 154"
              stroke="#FCFCF5"
              strokeWidth="3"
              strokeLinecap="round"
              strokeOpacity="0.65"
            />
          </g>

          {/* Outer glass sphere crisp 1.75px rim (draws in first!) */}
          <motion.circle
            cx="230"
            cy="222"
            r="154"
            stroke="#123D2B"
            strokeWidth="1.75"
            initial={reduced ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.85, ease: EASE_EDITORIAL }}
          />
          <circle
            cx="230"
            cy="222"
            r="155.5"
            stroke="#FCFCF5"
            strokeOpacity="0.6"
            strokeWidth="0.9"
          />

          {/* Floating winged samara seeds outside the globe */}
          <motion.g
            style={reduced ? undefined : { x: pollenShiftX, y: pollenShiftY }}
            animate={animateLive ? { y: [0, -7, 0] } : undefined}
            transition={animateLive ? { duration: 7.5, repeat: Infinity, ease: "easeInOut" } : undefined}
          >
            <g transform="translate(58, 92) rotate(-20)">
              <path
                d="M0 11 C7 -1, 22 -1, 25 9 C17 17, 6 16, 0 11 Z"
                fill="#C5E86C"
                stroke="#0A1F15"
                strokeWidth="1.4"
              />
              <circle cx="4" cy="11" r="2.2" fill="#123D2B" />
            </g>
            <g transform="translate(362, 326) rotate(24)">
              <path
                d="M0 10 C8 -2, 23 0, 25 11 C15 19, 4 15, 0 10 Z"
                fill="#DDEBDD"
                stroke="#0A1F15"
                strokeWidth="1.4"
              />
            </g>
          </motion.g>
        </svg>
      </motion.div>

      {/* Clean padded specimen plate caption — never overlaps border */}
      <div className="pt-3.5 px-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-widest text-charcoal">
        <span>{(reduced ? CAPTION_TEXT : CAPTION_TEXT.slice(0, typedLen))}</span>
        <span className="tabular-nums text-forest font-medium">
          31°13&apos;{latSeconds}&quot;N · 75°33&apos;{lonSeconds}&quot;E
        </span>
      </div>
    </motion.div>
  );
}

/**
 * Grid-anchored botanical plate for "01 — THE CHALLENGE" with scroll-linked stroke drawing.
 */
export function LeafVenationIllustration({
  className = "w-full max-w-[220px]",
  caption = "FIG. 02 — VASCULAR VENATION",
}: {
  className?: string;
  caption?: string | null;
}) {
  const { reducedMotion: reduced } = useDevicePerformance();
  const frameClass = caption
    ? `border border-ink/30 bg-mint/70 p-4 ${className}`
    : className;

  return (
    <figure className={frameClass}>
      <svg viewBox="0 0 180 140" fill="none" className="w-full h-auto" aria-hidden="true">
        {caption && (
          <rect x="8" y="8" width="164" height="124" stroke="#123D2B" strokeOpacity="0.18" strokeWidth="1" />
        )}
        <motion.path
          d="M34 114 C42 58, 78 26, 142 22 C136 78, 98 108, 34 114 Z"
          fill="#DDEBDD"
          stroke="#0A1F15"
          strokeWidth="1.6"
          initial={reduced ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.9, ease: EASE_EDITORIAL }}
        />
        <motion.path
          d="M34 114 L142 22"
          stroke="#0A1F15"
          strokeWidth="1.5"
          initial={reduced ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.7, delay: 0.25, ease: EASE_EDITORIAL }}
        />
        <path d="M62 90 L58 60" stroke="#123D2B" strokeWidth="1.2" />
        <path d="M84 72 L81 44" stroke="#123D2B" strokeWidth="1.2" />
        <path d="M108 52 L106 32" stroke="#123D2B" strokeWidth="1.1" />
        <path d="M72 82 L104 80" stroke="#123D2B" strokeWidth="1.2" />
        <path d="M96 62 L124 60" stroke="#123D2B" strokeWidth="1.2" />
      </svg>
      {caption && (
        <figcaption className="mt-2.5 pt-2 border-t border-ink/15 font-mono text-[10px] uppercase tracking-widest text-charcoal">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

/**
 * Grid-anchored root-system specimen plate with scroll-linked stroke drawing.
 */
export function RootSystemIllustration({
  className = "w-full max-w-[220px]",
  caption = "FIG. 03 — SUBSTRATE ROOT NETWORK",
}: {
  className?: string;
  caption?: string | null;
}) {
  const { reducedMotion: reduced } = useDevicePerformance();
  const frameClass = caption
    ? `border border-ink/30 bg-mint/70 p-4 ${className}`
    : className;

  return (
    <figure className={frameClass}>
      <svg viewBox="0 0 180 140" fill="none" className="w-full h-auto" aria-hidden="true">
        <line x1="16" y1="42" x2="164" y2="42" stroke="#0A1F15" strokeWidth="1.5" />
        <motion.path
          d="M90 16 L90 118"
          stroke="#0A1F15"
          strokeWidth="1.6"
          initial={reduced ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.85, ease: EASE_EDITORIAL }}
        />
        <motion.path
          d="M90 50 C70 60, 52 78, 40 106"
          stroke="#123D2B"
          strokeWidth="1.5"
          initial={reduced ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.75, delay: 0.2, ease: EASE_EDITORIAL }}
        />
        <motion.path
          d="M90 58 C110 68, 128 86, 140 112"
          stroke="#123D2B"
          strokeWidth="1.5"
          initial={reduced ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.75, delay: 0.28, ease: EASE_EDITORIAL }}
        />
        <path d="M68 72 C60 86, 64 100, 62 118" stroke="#248A57" strokeWidth="1.2" />
        <path d="M112 80 C120 92, 116 106, 118 122" stroke="#248A57" strokeWidth="1.2" />
        <circle cx="90" cy="16" r="5" fill="#C5E86C" stroke="#0A1F15" strokeWidth="1.5" />
      </svg>
      {caption && (
        <figcaption className="mt-2.5 pt-2 border-t border-ink/15 font-mono text-[10px] uppercase tracking-widest text-charcoal">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
