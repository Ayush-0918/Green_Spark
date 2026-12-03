"use client";

import { useEffect, useImperativeHandle, useRef, forwardRef } from "react";
import {
  CTIT_REVEAL_CONFIG,
  CTIT_VIEWBOX_H,
  CTIT_VIEWBOX_W,
} from "./config";
import type { FireMotionControl } from "./WebGLTorchFire";

export interface SparkFuseHandle {
  emitBurst: (x: number, y: number, count?: number, withRing?: boolean) => void;
  emitShatterEmbers: () => void;
}

interface SparkFuseCanvasProps {
  active: boolean;
  isMobile: boolean;
  reducedMotion: boolean;
  svgRootRef: React.RefObject<HTMLDivElement | null>;
  fireControlRef: React.MutableRefObject<FireMotionControl>;
}

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  hue: string;
}

interface SnapRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

interface FuseRunner {
  pathEl: SVGGeometryElement;
  length: number;
  offset: number;
  speed: number;
  trail: Array<{ x: number; y: number }>;
}

export const SparkFuseCanvas = forwardRef<SparkFuseHandle, SparkFuseCanvasProps>(
  function SparkFuseCanvas(
    { active, isMobile, reducedMotion, svgRootRef, fireControlRef },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const embersRef = useRef<EmberParticle[]>([]);
    const ringsRef = useRef<SnapRing[]>([]);
    const maxEmbers = isMobile
      ? CTIT_REVEAL_CONFIG.particles.mobileEmbers
      : CTIT_REVEAL_CONFIG.particles.desktopEmbers;

    useImperativeHandle(ref, () => ({
      emitBurst(x: number, y: number, count = 7, withRing = true) {
        if (reducedMotion) return;
        const n = isMobile ? Math.max(3, Math.floor(count * 0.55)) : count;
        for (let i = 0; i < n; i++) {
          if (embersRef.current.length >= maxEmbers + 24) break;
          const a = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.45;
          const spd = 1.1 + Math.random() * 2.6;
          embersRef.current.push({
            x,
            y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 0.5,
            life: 0,
            maxLife: 24 + Math.random() * 18,
            size: 2.2 + Math.random() * 2.8,
            hue: Math.random() > 0.35 ? "#FFE47A" : "#FF8A34",
          });
        }
        if (withRing) {
          ringsRef.current.push({
            x,
            y,
            r: 8,
            maxR: 62,
            alpha: 0.72,
          });
        }
      },
      emitShatterEmbers() {
        if (reducedMotion) return;
        const burstCount = isMobile ? 16 : 36;
        for (let i = 0; i < burstCount; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 2.4 + Math.random() * 6.5;
          embersRef.current.push({
            x: 512 + (Math.random() - 0.5) * 32,
            y: 255 + (Math.random() - 0.5) * 38,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 1.2,
            life: 0,
            maxLife: 38 + Math.random() * 28,
            size: 2.5 + Math.random() * 3.8,
            hue: i % 3 === 0 ? "#FFF4C2" : i % 2 === 0 ? "#FFCB29" : "#EE5337",
          });
        }
        ringsRef.current.push({
          x: 512,
          y: 255,
          r: 18,
          maxR: 260,
          alpha: 0.85,
        });
      },
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas || reducedMotion) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const syncCanvas = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const rect = canvas.getBoundingClientRect();
        const w = Math.max(2, Math.round(rect.width * dpr));
        const h = Math.max(2, Math.round(rect.height * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
      };

      syncCanvas();
      const ro = new ResizeObserver(syncCanvas);
      ro.observe(canvas);

      // Build SVG getPointAtLength runners from the 4 fuse outlines
      const buildFuses = (): FuseRunner[] => {
        const container = svgRootRef.current;
        if (!container) return [];
        const nodes = container.querySelectorAll<SVGGeometryElement>("[data-fuse-path]");
        const runners: FuseRunner[] = [];
        nodes.forEach((node, idx) => {
          const totalLen = node.getTotalLength?.() ?? 0;
          if (totalLen > 10) {
            runners.push({
              pathEl: node,
              length: totalLen,
              offset: (idx * totalLen) / 4,
              speed: idx === 0 ? 5.6 : idx === 1 ? -4.4 : idx === 2 ? 4.8 : -3.4,
              trail: [],
            });
          }
        });
        return runners;
      };

      let fuses: FuseRunner[] = [];
      let rafId = 0;
      let tick = 0;

      const render = () => {
        if (!active || document.visibilityState === "hidden") return;
        tick += 1;

        if (fuses.length === 0) {
          fuses = buildFuses();
        }

        const cw = canvas.width;
        const ch = canvas.height;
        const sx = cw / CTIT_VIEWBOX_W;
        const sy = ch / CTIT_VIEWBOX_H;

        ctx.clearRect(0, 0, cw, ch);

        const ctrl = fireControlRef.current;

        // 1. Spawn steady rising embers above torch tip
        const spawnEvery = ctrl.emberRate > 1.3 ? 2 : 4;
        if (tick % spawnEvery === 0 && embersRef.current.length < maxEmbers) {
          embersRef.current.push({
            x: 512 + (Math.random() - 0.5) * 38,
            y: 265 - Math.random() * 45,
            vx: (Math.random() - 0.5) * 0.9 + ctrl.lean * 0.8,
            vy: -(1.2 + Math.random() * 2.1) * ctrl.intensity,
            life: 0,
            maxLife: 40 + Math.random() * 34,
            size: 1.8 + Math.random() * 2.4,
            hue: Math.random() > 0.4 ? "#FFCB29" : "#EE5337",
          });
        }

        // 2. Render & advance "Frames Burning" SVG getPointAtLength() sparks
        if (ctrl.fuseActive > 0.04 && fuses.length > 0) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const sparkFade = Math.min(1, ctrl.fuseActive);

          for (const f of fuses) {
            f.offset = (f.offset + f.speed + f.length) % f.length;
            const pt = f.pathEl.getPointAtLength(f.offset);
            f.trail.push({ x: pt.x, y: pt.y });
            const maxTrail = isMobile ? 12 : 20;
            if (f.trail.length > maxTrail) f.trail.shift();

            // Draw fading molten trail
            for (let i = 1; i < f.trail.length; i++) {
              const frac = i / f.trail.length;
              const pPrev = f.trail[i - 1];
              const pCurr = f.trail[i];
              ctx.strokeStyle = `rgba(255, ${Math.round(140 + 100 * frac)}, 44, ${(
                frac *
                0.78 *
                sparkFade
              ).toFixed(3)})`;
              ctx.lineWidth = Math.max(1.2, frac * 4.8 * sx);
              ctx.lineCap = "round";
              ctx.beginPath();
              ctx.moveTo(pPrev.x * sx, pPrev.y * sy);
              ctx.lineTo(pCurr.x * sx, pCurr.y * sy);
              ctx.stroke();
            }

            // Bright hot fuse head dot
            ctx.fillStyle = `rgba(255, 246, 200, ${sparkFade.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(pt.x * sx, pt.y * sy, 4.2 * sx, 0, Math.PI * 2);
            ctx.fill();

            // Tiny flying spark shed from burning tip
            if (
              tick % (isMobile ? 6 : 3) === 0 &&
              embersRef.current.length < maxEmbers + 16
            ) {
              embersRef.current.push({
                x: pt.x,
                y: pt.y,
                vx: (Math.random() - 0.5) * 1.9,
                vy: -0.6 - Math.random() * 1.6,
                life: 0,
                maxLife: 18 + Math.random() * 14,
                size: 1.5 + Math.random() * 1.6,
                hue: "#FFE47A",
              });
            }
          }
          ctx.restore();
        }

        // 3. Render expanding magnetic snap ring pulses
        for (let i = ringsRef.current.length - 1; i >= 0; i--) {
          const ring = ringsRef.current[i];
          ring.r += (ring.maxR - ring.r) * 0.16 + 1.4;
          ring.alpha *= 0.90;
          if (ring.alpha < 0.03) {
            ringsRef.current.splice(i, 1);
            continue;
          }
          ctx.strokeStyle = `rgba(255, 212, 82, ${ring.alpha.toFixed(3)})`;
          ctx.lineWidth = 2.4 * sx;
          ctx.beginPath();
          ctx.arc(ring.x * sx, ring.y * sy, ring.r * sx, 0, Math.PI * 2);
          ctx.stroke();
        }

        // 4. Update & draw glowing ember particles
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let i = embersRef.current.length - 1; i >= 0; i--) {
          const p = embersRef.current[i];
          p.life += 1;
          if (p.life >= p.maxLife) {
            embersRef.current.splice(i, 1);
            continue;
          }
          p.x += p.vx + Math.sin(tick * 0.08 + i) * 0.25;
          p.y += p.vy;
          p.vy *= 0.992;
          const fade = Math.sin((1 - p.life / p.maxLife) * Math.PI * 0.5);
          ctx.globalAlpha = Math.max(0, Math.min(1, fade));
          ctx.fillStyle = p.hue;
          ctx.beginPath();
          ctx.arc(p.x * sx, p.y * sy, p.size * sx * fade, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        rafId = requestAnimationFrame(render);
      };

      if (active) {
        rafId = requestAnimationFrame(render);
      }

      const onVis = () => {
        cancelAnimationFrame(rafId);
        if (active && document.visibilityState === "visible") {
          rafId = requestAnimationFrame(render);
        }
      };
      document.addEventListener("visibilitychange", onVis);

      return () => {
        cancelAnimationFrame(rafId);
        document.removeEventListener("visibilitychange", onVis);
        ro.disconnect();
      };
    }, [active, isMobile, reducedMotion, svgRootRef, fireControlRef, maxEmbers]);

    if (reducedMotion) return null;

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-40 h-full w-full"
      />
    );
  }
);
