"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, RotateCcw } from "lucide-react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { CTIT_REVEAL_CONFIG } from "./config";
import { CtitEmblemSvg } from "./CtitEmblemSvg";
import { WebGLTorchFire, type FireMotionControl } from "./WebGLTorchFire";
import { SparkFuseCanvas, type SparkFuseHandle } from "./SparkFuseCanvas";
import "./ctit.css";

gsap.registerPlugin(ScrollTrigger);

export function CtitEmblemReveal() {
  const reducedMotion = useReducedMotion();

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const shakeRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const svgContainerRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const glowAuraRef = useRef<HTMLDivElement>(null);
  const sparkCanvasRef = useRef<SparkFuseHandle>(null);

  const [isMobile, setIsMobile] = useState(false);
  const [inView, setInView] = useState(false);
  const [webglReady, setWebglReady] = useState(true);
  const [phaseProgress, setPhaseProgress] = useState(0);
  const [isAnimatingPieces, setIsAnimatingPieces] = useState(false);

  const fireControlRef = useRef<FireMotionControl>({
    intensity: 1.0,
    lean: 0,
    burst: 0,
    fuseActive: 0.75,
    emberRate: 1.0,
  });

  // Track pointer tilt & exploded magnetic repel without React re-renders
  const tiltStateRef = useRef({
    targetX: 0,
    targetY: 0,
    currX: 0,
    currY: 0,
    pointerNormX: 0,
    pointerNormY: 0,
    pointerActive: false,
    coarsePointer: false,
  });

  const activeTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const hasPlayedShatterBurstRef = useRef(false);

  // Detect screen breakpoint for paired laurel count & mobile non-pinned auto-play
  useEffect(() => {
    const check = () => {
      setIsMobile(window.innerWidth < 1024);
      tiltStateRef.current.coarsePointer = window.matchMedia(
        "(hover: none) or (pointer: coarse)"
      ).matches;
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Track section visibility cleanly so off-screen WebGL/canvas pauses immediately
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === el) {
            setInView(entry.isIntersecting);
          }
        }
      },
      { rootMargin: "120px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Toggle SVG will-change only while pieces are actively in motion
  useEffect(() => {
    const root = svgContainerRef.current;
    if (!root) return;
    const pieces = root.querySelectorAll<SVGElement>(".ctit-piece");
    pieces.forEach((p) => {
      if (isAnimatingPieces && !reducedMotion) {
        p.classList.add("ctit-piece-animating");
      } else {
        p.classList.remove("ctit-piece-animating");
      }
    });
  }, [isAnimatingPieces, reducedMotion]);

  // Smooth +-12 deg pointer 3D tilt (lerped) + gentle mobile sway + float loop
  useEffect(() => {
    if (reducedMotion || !inView) return;

    let rafId = 0;
    const t0 = performance.now();

    const tick = (now: number) => {
      if (document.visibilityState === "hidden") return;
      const elapsed = (now - t0) * 0.001;
      const s = tiltStateRef.current;

      if (s.coarsePointer) {
        s.targetX = Math.sin(elapsed * 0.65) * 4.5;
        s.targetY = Math.cos(elapsed * 0.48) * 3.8;
      }

      s.currX += (s.targetX - s.currX) * 0.08;
      s.currY += (s.targetY - s.currY) * 0.08;
      const idleFloatY = Math.sin(elapsed * 1.1) * 5.5;

      if (tiltRef.current) {
        tiltRef.current.style.transform = `translate3d(0, ${idleFloatY.toFixed(
          2
        )}px, 0) rotateX(${(-s.currY).toFixed(2)}deg) rotateY(${s.currX.toFixed(
          2
        )}deg)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, reducedMotion]);

  /**
   * Builds the deterministic SHATTER -> FLOAT -> REASSEMBLE -> IGNITE master timeline.
   * Normalized on a 10.0s timeline so scroll-scrub percentages match verbatim:
   *  0.0..1.0 (0-10%)   INTACT + tension flame lean
   *  1.0..2.5 (10-25%)  SHATTER shockwave + blast + shake
   *  2.5..5.0 (25-50%)  FLOAT IN 3D SPACE + depth dolly + ember glow
   *  5.0..8.5 (50-85%)  REASSEMBLE in ordered layers with magnetic snap bursts
   *  8.5..10.0 (85-100%) IGNITE + burning SVG fuse + headline reveal
   */
  const buildSequenceTimeline = useCallback(
    (compactTimeline: boolean) => {
      const container = svgContainerRef.current;
      const camera = cameraRef.current;
      const shakeEl = shakeRef.current;
      const flashEl = flashRef.current;
      const headline = headlineRef.current;
      if (!container || !camera) return null;

      const scaleFactor = compactTimeline
        ? CTIT_REVEAL_CONFIG.replayDurationSec / 10
        : 0.54;

      const dur = (d: number) => d * scaleFactor;
      const at = (pctSec: number) => pctSec * scaleFactor;

      const q = (group: string) =>
        Array.from(
          container.querySelectorAll<SVGElement>(`[data-group="${group}"]`)
        );

      const allPieces = Array.from(
        container.querySelectorAll<SVGElement>(".ctit-piece")
      );
      const shockRing = container.querySelector<SVGCircleElement>(
        "[data-shockwave-ring]"
      );

      // Reset everything cleanly to assembled state before chaining keyframes
      gsap.set(allPieces, {
        x: 0,
        y: 0,
        z: 0,
        rotationX: 0,
        rotationY: 0,
        rotation: 0,
        scale: 1,
        opacity: 1,
      });
      gsap.set(camera, { scale: 1 });
      if (headline) {
        gsap.set(headline, {
          opacity: compactTimeline ? 0 : 1,
          y: compactTimeline ? 14 : 0,
        });
      }

      const tl = gsap.timeline({
        paused: true,
        onStart: () => {
          setIsAnimatingPieces(true);
          hasPlayedShatterBurstRef.current = false;
        },
        onUpdate: () => {
          const p = tl.progress();
          setPhaseProgress(p);
          if (p >= 0.1 && p <= 0.19 && !hasPlayedShatterBurstRef.current) {
            hasPlayedShatterBurstRef.current = true;
            sparkCanvasRef.current?.emitShatterEmbers();
          }
          if (p < 0.06) {
            hasPlayedShatterBurstRef.current = false;
          }
        },
        onComplete: () => {
          setIsAnimatingPieces(false);
        },
      });

      // --- Phase 0 (0 - 10%): Intact + tension build ---
      tl.to(
        fireControlRef.current,
        {
          lean: 0.42,
          intensity: 1.48,
          fuseActive: 0.15,
          duration: dur(1.0),
          ease: "power2.in",
        },
        at(0.0)
      );

      if (headline) {
        tl.fromTo(
          headline,
          { opacity: 0.18, y: 12 },
          { opacity: 0, y: 16, duration: dur(0.8), ease: "power1.in" },
          at(0.2)
        );
      }

      // --- Phase 1 (10 - 25%): Flash, Shockwave, Shake & Deterministic 3D Shatter ---
      tl.to(
        fireControlRef.current,
        {
          lean: 0,
          intensity: 2.0,
          burst: 1.35,
          emberRate: 2.4,
          fuseActive: 0,
          duration: dur(0.35),
          ease: "power4.out",
        },
        at(1.0)
      );

      if (flashEl) {
        tl.fromTo(
          flashEl,
          { opacity: 0 },
          { opacity: 0.58, duration: dur(0.14), ease: "power2.out" },
          at(1.0)
        ).to(
          flashEl,
          { opacity: 0, duration: dur(0.55), ease: "power2.in" },
          at(1.14)
        );
      }

      if (shockRing) {
        tl.fromTo(
          shockRing,
          { attr: { r: 24 }, opacity: 0.92 },
          {
            attr: { r: 540 },
            opacity: 0,
            duration: dur(0.85),
            ease: "expo.out",
          },
          at(1.0)
        );
      }

      // Short crisp ~6px screen shake without overflowing container
      if (shakeEl) {
        tl.to(shakeEl, { x: -6, y: 4, duration: dur(0.06) }, at(1.02))
          .to(shakeEl, { x: 6, y: -5, duration: dur(0.06) }, at(1.08))
          .to(shakeEl, { x: -4, y: 3, duration: dur(0.06) }, at(1.14))
          .to(shakeEl, { x: 0, y: 0, duration: dur(0.16), ease: "power2.out" }, at(1.2));
      }

      // Launch outer layers first, then inner layers
      const groupDelayOrder: Array<[string, number]> = [
        ["outer-gold-arc", 0.0],
        ["blue-ring-arc", 0.05],
        ["arc-letter", 0.09],
        ["gold-dot", 0.09],
        ["inner-disc", 0.14],
        ["laurel-leaf", 0.16],
        ["nib-part", 0.2],
        ["ribbon-wing-left", 0.12],
        ["ribbon-wing-right", 0.12],
        ["ribbon-center", 0.18],
        ["ct-box-bg", 0.22],
        ["ct-glyph", 0.24],
        ["punjab-letter", 0.24],
        ["inst-letter", 0.26],
        ["tech-letter", 0.28],
      ];

      for (const [grpName, delayOffset] of groupDelayOrder) {
        const els = q(grpName);
        els.forEach((el, idx) => {
          const tx = Number(el.dataset.tx ?? 0);
          const ty = Number(el.dataset.ty ?? 0);
          const tz = Number(el.dataset.tz ?? 0);
          const rx = Number(el.dataset.rx ?? 0);
          const ry = Number(el.dataset.ry ?? 0);
          const rz = Number(el.dataset.rz ?? 0);
          const depth = Number(el.dataset.depth ?? 0.5);

          const startT = at(1.02 + delayOffset + (idx % 5) * 0.025);
          const depthScale = 0.72 + depth * 0.42;
          const depthOpacity = 0.48 + depth * 0.52;

          // Shatter out (10-25%) -> Weightless float drift (25-50%)
          tl.to(
            el,
            {
              x: tx * 0.85,
              y: ty * 0.85,
              z: tz * 0.85,
              rotationX: rx * 0.72,
              rotationY: ry * 0.72,
              rotation: rz * 0.72,
              scale: depthScale,
              opacity: depthOpacity,
              duration: dur(1.35),
              ease: "expo.out",
            },
            startT
          ).to(
            el,
            {
              x: tx * 1.06,
              y: ty * 1.04 - 16 * depth,
              z: tz * 1.05,
              rotationX: rx,
              rotationY: ry,
              rotation: rz,
              scale: depthScale * 1.05,
              duration: dur(2.35),
              ease: "sine.inOut",
            },
            at(2.5)
          );
        });
      }

      // --- Phase 2 (25 - 50%): Camera dolly forward + ember edge cool-down ---
      tl.to(
        camera,
        { scale: 1.11, duration: dur(2.4), ease: "sine.inOut" },
        at(2.5)
      ).to(
        fireControlRef.current,
        {
          intensity: 1.08,
          burst: 0.15,
          emberRate: 1.4,
          duration: dur(2.2),
          ease: "power1.out",
        },
        at(2.6)
      );

      // --- Phase 3 (50 - 85%): Ordered Reassembly with back.out / expo.out snap ---
      const snapGroup = (
        group: string,
        startSec: number,
        spanSec: number,
        staggerSec: number,
        fromOverride?: gsap.TweenVars,
        pulseCoord?: [number, number]
      ) => {
        const els = q(group);
        if (els.length === 0) return;
        tl.to(
          els,
          {
            x: 0,
            y: 0,
            z: 0,
            rotationX: 0,
            rotationY: 0,
            rotation: 0,
            scale: 1,
            opacity: 1,
            duration: dur(spanSec),
            stagger: dur(staggerSec),
            ease: "back.out(1.45)",
            ...fromOverride,
            onComplete: pulseCoord
              ? () => {
                  sparkCanvasRef.current?.emitBurst(
                    pulseCoord[0],
                    pulseCoord[1],
                    7,
                    true
                  );
                }
              : undefined,
          },
          at(startSec)
        );
      };

      // Exact requested choreography order:
      // Outer ring -> blue ring -> C-T-I-T + dots -> disc -> laurel bottom-up -> nib -> folded ribbon -> CT box -> letters
      snapGroup("outer-gold-arc", 5.0, 0.7, 0.04, undefined, [512, 16]);
      snapGroup("blue-ring-arc", 5.38, 0.65, 0.04, undefined, [512, 60]);
      snapGroup("arc-letter", 5.75, 0.55, 0.05);
      snapGroup("gold-dot", 5.85, 0.45, 0.06, undefined, [186, 442]);
      snapGroup("inner-disc", 6.08, 0.65, 0, { ease: "expo.out" }, [512, 398]);
      snapGroup("laurel-leaf", 6.32, 0.65, 0.014, undefined, [512, 513]);
      snapGroup("nib-part", 6.85, 0.52, 0.06, undefined, [512, 330]);
      snapGroup(
        "ribbon-wing-left",
        7.12,
        0.58,
        0,
        { ease: "back.out(1.6)" }
      );
      snapGroup(
        "ribbon-wing-right",
        7.12,
        0.58,
        0,
        { ease: "back.out(1.6)" }
      );
      snapGroup(
        "ribbon-center",
        7.26,
        0.55,
        0,
        { ease: "back.out(1.3)" },
        [512, 760]
      );
      snapGroup("ct-box-bg", 7.55, 0.45, 0, undefined, [511, 691]);
      snapGroup("ct-glyph", 7.68, 0.42, 0.05);
      snapGroup("punjab-letter", 7.75, 0.42, 0.035);
      snapGroup("inst-letter", 7.9, 0.45, 0.02);
      snapGroup("tech-letter", 8.05, 0.48, 0.024, undefined, [512, 866]);

      tl.to(
        camera,
        { scale: 1.0, duration: dur(1.4), ease: "expo.out" },
        at(7.1)
      );

      // --- Phase 4 (85 - 100%): Full Ignition, Burning Fuse Outlines & Headline Reveal ---
      tl.to(
        fireControlRef.current,
        {
          intensity: 1.65,
          burst: 1.15,
          fuseActive: 1.0,
          emberRate: 1.8,
          duration: dur(0.55),
          ease: "power3.out",
        },
        at(8.5)
      ).to(
        fireControlRef.current,
        {
          intensity: 1.05,
          burst: 0.0,
          fuseActive: 0.85,
          emberRate: 1.0,
          duration: dur(0.95),
          ease: "power2.out",
        },
        at(9.05)
      );

      if (glowAuraRef.current) {
        tl.fromTo(
          glowAuraRef.current,
          { scale: 0.85 },
          { scale: 1.24, duration: dur(0.6), ease: "expo.out" },
          at(8.5)
        ).to(
          glowAuraRef.current,
          { scale: 1.0, duration: dur(0.9), ease: "power2.out" },
          at(9.1)
        );
      }

      if (headline) {
        tl.to(
          headline,
          {
            opacity: 1,
            y: 0,
            duration: dur(0.85),
            ease: "expo.out",
          },
          at(8.75)
        );
      }

      return tl;
    },
    []
  );

  // Wire ScrollTrigger desktop pinning OR mobile play-once sequence
  useEffect(() => {
    if (reducedMotion) return;
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add("(min-width: 1024px)", () => {
        const tl = buildSequenceTimeline(false);
        if (!tl) return;
        activeTimelineRef.current = tl;

        if (CTIT_REVEAL_CONFIG.enableDesktopPinning) {
          ScrollTrigger.create({
            trigger: section,
            start: "top top",
            end: () => `+=${Math.round((CTIT_REVEAL_CONFIG.scrollLengthVh / 100) * window.innerHeight)}`,
            pin: stage,
            scrub: 1,
            invalidateOnRefresh: true,
            animation: tl,
          });
        } else {
          ScrollTrigger.create({
            trigger: section,
            start: "top 68%",
            once: true,
            onEnter: () => tl.play(0),
          });
        }
      });

      mm.add("(max-width: 1023px)", () => {
        const tl = buildSequenceTimeline(true);
        if (!tl) return;
        activeTimelineRef.current = tl;

        ScrollTrigger.create({
          trigger: section,
          start: "top 75%",
          once: true,
          onEnter: () => tl.play(0),
        });
      });
    }, section);

    return () => {
      ctx.revert();
    };
  }, [reducedMotion, buildSequenceTimeline]);

  // Replay sequence on click/tap or "Replay" button (~4.1s time-based)
  const triggerReplay = useCallback(() => {
    if (reducedMotion) return;
    hasPlayedShatterBurstRef.current = false;
    const tl = activeTimelineRef.current;
    if (tl) {
      tl.pause();
      tl.progress(0);
      gsap.to(tl, {
        progress: 1,
        duration: CTIT_REVEAL_CONFIG.replayDurationSec,
        ease: "none",
      });
    }
    fireControlRef.current.burst = 1.1;
    sparkCanvasRef.current?.emitBurst(512, 240, 14, true);
  }, [reducedMotion]);

  const handleSkip = useCallback(() => {
    const nextSection = document.getElementById("challenge");
    if (nextSection) {
      nextSection.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
      });
    }
  }, [reducedMotion]);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (reducedMotion || tiltStateRef.current.coarsePointer) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2; // -1..1
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      tiltStateRef.current.targetX = Math.max(-1, Math.min(1, nx)) * 12;
      tiltStateRef.current.targetY = Math.max(-1, Math.min(1, ny)) * 12;
      tiltStateRef.current.pointerNormX = nx;
      tiltStateRef.current.pointerNormY = ny;
      tiltStateRef.current.pointerActive = true;

      // Subtle magnetic hover repel strictly during the float phase (25-55%)
      if (
        phaseProgress > 0.24 &&
        phaseProgress < 0.54 &&
        svgContainerRef.current
      ) {
        const px = ((e.clientX - rect.left) / rect.width) * 1024;
        const py = ((e.clientY - rect.top) / rect.height) * 906;
        const pieces =
          svgContainerRef.current.querySelectorAll<SVGElement>(".ctit-piece");
        pieces.forEach((p, i) => {
          if (i % 2 !== 0) return;
          const b = p.getBoundingClientRect();
          const cx = b.left + b.width / 2 - rect.left;
          const cy = b.top + b.height / 2 - rect.top;
          const dx = cx - (e.clientX - rect.left);
          const dy = cy - (e.clientY - rect.top);
          const dist = Math.hypot(dx, dy);
          if (dist < 130 && dist > 1) {
            const push = ((130 - dist) / 130) * 18;
            const repX = (dx / dist) * push;
            const repY = (dy / dist) * push;
            gsap.set(p, { marginLeft: 0 });
            if (Math.abs(px) >= 0 && Math.abs(py) >= 0) {
              p.style.translate = `${repX.toFixed(1)}px ${repY.toFixed(1)}px`;
            }
          } else if (p.style.translate) {
            p.style.translate = "";
          }
        });
      }
    },
    [reducedMotion, phaseProgress]
  );

  const handlePointerLeave = useCallback(() => {
    tiltStateRef.current.targetX = 0;
    tiltStateRef.current.targetY = 0;
    tiltStateRef.current.pointerActive = false;
    if (svgContainerRef.current) {
      svgContainerRef.current
        .querySelectorAll<SVGElement>(".ctit-piece")
        .forEach((p) => {
          if (p.style.translate) p.style.translate = "";
        });
    }
  }, []);

  // Clear temporary hover repel offset once reassembly completes
  useEffect(() => {
    if (phaseProgress >= 0.55 && svgContainerRef.current) {
      svgContainerRef.current
        .querySelectorAll<SVGElement>(".ctit-piece")
        .forEach((p) => {
          if (p.style.translate) p.style.translate = "";
        });
    }
  }, [phaseProgress]);

  const phaseLabel =
    phaseProgress < 0.1
      ? "IGNITED"
      : phaseProgress < 0.25
      ? "SHATTER"
      : phaseProgress < 0.5
      ? "ZERO-G DRIFT"
      : phaseProgress < 0.85
      ? "REASSEMBLY"
      : "INFLAMED";

  return (
    <section
      ref={sectionRef}
      id="ctit-reveal"
      aria-label="CT Institute of Technology interactive 3D emblem showcase"
      className="ctit-reveal-root"
    >
      {/* Smooth gradient transition from warm cream (#FCFCF5) into deep forest (#0B1F17) */}
      <div className="ctit-edge-top" aria-hidden="true" />

      {/* Viewport stage (GSAP ScrollTrigger pins this element across ~300vh on desktop) */}
      <div ref={stageRef} className="ctit-stage-viewport">
        {/* Flash burst overlay for shatter moment */}
        <div
          ref={flashRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-30 opacity-0"
          style={{
            background:
              "radial-gradient(circle at 50% 42%, rgba(255,244,194,0.92), rgba(238,83,55,0.35) 36%, transparent 72%)",
          }}
        />

        {/* Pre-baked warm ambient fire aura */}
        <div
          ref={glowAuraRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 ctit-stage-flame-aura"
        />

        {/* Top bar: Mono Eyebrow + Phase status + Skip & Replay controls */}
        <div className="relative z-40 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="font-mono text-[11px] sm:text-xs uppercase tracking-[0.18em] text-[#C5E86C]">
            CT INSTITUTE OF TECHNOLOGY · SHAHPUR
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {!reducedMotion && (
              <span
                aria-hidden="true"
                className="hidden sm:inline-flex items-center gap-1.5 border border-[#C5E86C]/30 bg-[#0B1F17]/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-[#FCFCF5]/75"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#FFCB29]" />
                {phaseLabel}
              </span>
            )}
            {!reducedMotion && (
              <button
                type="button"
                onClick={triggerReplay}
                aria-label="Replay CTIT emblem animation"
                className="inline-flex min-h-[44px] items-center gap-1.5 border border-[#FCFCF5]/35 bg-[#123D2B]/70 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-[#FCFCF5] hover:border-[#C5E86C] hover:text-[#C5E86C] transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Replay
              </button>
            )}
            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex min-h-[44px] items-center gap-1.5 border border-[#FCFCF5]/35 bg-[#0B1F17]/80 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-[#FCFCF5] hover:border-[#C5E86C] hover:text-[#C5E86C] transition-colors"
            >
              Skip
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Centerpiece: 3D Perspective Specimen Stage holding CTIT Emblem + WebGL Fire + Embers */}
        <div className="relative z-20 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 flex-1 flex items-center justify-center py-3 sm:py-4">
          <div
            ref={shakeRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            onClick={triggerReplay}
            role="button"
            tabIndex={0}
            aria-label="Interactive 3D CTIT emblem — click or press Enter to replay animation"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                triggerReplay();
              }
            }}
            className="ctit-perspective-shell relative w-full max-w-[340px] sm:max-w-[440px] lg:max-w-[500px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5E86C] p-3 sm:p-5 border border-[#C5E86C]/25 bg-[#081711]/55"
          >
            {/* Corner bracket specimen marks */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-px -left-px h-3.5 w-3.5 border-t-2 border-l-2 border-[#C5E86C]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-px -right-px h-3.5 w-3.5 border-t-2 border-r-2 border-[#C5E86C]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-px -left-px h-3.5 w-3.5 border-b-2 border-l-2 border-[#C5E86C]"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-px -right-px h-3.5 w-3.5 border-b-2 border-r-2 border-[#C5E86C]"
            />

            <div ref={cameraRef} className="ctit-preserve-3d w-full">
              <div
                ref={tiltRef}
                className="ctit-preserve-3d relative w-full"
              >
                <div ref={svgContainerRef} className="ctit-preserve-3d relative z-10">
                  <CtitEmblemSvg
                    compactMobile={isMobile}
                    showFallbackFlame={reducedMotion || !webglReady}
                  />
                </div>

                {/* Live WebGL GLSL Flame Canvas anchored directly to nib crown */}
                <WebGLTorchFire
                  active={inView && !reducedMotion}
                  reducedMotion={reducedMotion}
                  fireControlRef={fireControlRef}
                  stageElRef={stageRef}
                  onWebGLStatus={setWebglReady}
                />

                {/* Embers, magnetic snap rings & SVG getPointAtLength burning fuse */}
                <SparkFuseCanvas
                  ref={sparkCanvasRef}
                  active={inView && !reducedMotion}
                  isMobile={isMobile}
                  reducedMotion={reducedMotion}
                  svgRootRef={svgContainerRef}
                  fireControlRef={fireControlRef}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Serif Headline Reveal */}
        <div className="relative z-30 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pb-10 sm:pb-12 text-center">
          <h2
            ref={headlineRef}
            className="font-serif text-2xl sm:text-4xl lg:text-5xl tracking-tight text-[#FCFCF5]"
          >
            Ideas that{" "}
            <em className="italic font-normal text-[#C5E86C]">ignite</em>{" "}
            change.
          </h2>
        </div>
      </div>

      {/* Smooth dark-forest-to-cream exit edge into "01 — THE CHALLENGE" */}
      <div className="ctit-edge-bottom" aria-hidden="true" />
    </section>
  );
}
