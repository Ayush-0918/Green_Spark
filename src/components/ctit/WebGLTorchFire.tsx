"use client";

import { useEffect, useRef } from "react";

export interface FireMotionControl {
  intensity: number; // ~0.85..2.1
  lean: number; // -0.5..0.5 (pre-shatter tension lean)
  burst: number; // 0..1.5 spike on shatter/ignite/click
  fuseActive: number; // 0..1 for burning fuse phase
  emberRate: number; // 0.3..2.5 multiplier
}

interface WebGLTorchFireProps {
  active: boolean;
  reducedMotion: boolean;
  fireControlRef: React.MutableRefObject<FireMotionControl>;
  stageElRef: React.RefObject<HTMLElement | null>;
  onWebGLStatus?: (supported: boolean) => void;
}

const VERTEX_SHADER = `
  attribute vec2 aPosition;
  varying vec2 vUv;
  void main() {
    vUv = aPosition * 0.5 + 0.5;
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uIntensity;
  uniform float uLean;
  uniform float uBurst;

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

  float snoise(vec2 v) {
    const vec4 C = vec4(
      0.211324865405187,
      0.366025403784439,
      -0.577350269189626,
      0.024390243902439
    );
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
    vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  float fbm(vec2 p) {
    float val = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
      val += amp * snoise(p);
      p = p * 2.04 + vec2(1.7, 9.2);
      amp *= 0.5;
    }
    return val;
  }

  void main() {
    vec2 uv = vUv;
    float y = uv.y;

    // Anchor bottom cleanly near nib tip (y ~ 0.14) and rise upward cleanly
    float flameHeight = mix(0.68, 0.92, clamp(uIntensity * 0.45 + uBurst * 0.4, 0.0, 1.0));
    float yn = clamp((y - 0.12) / flameHeight, 0.0, 1.0);

    // Pre-shatter lean & natural horizontal sway
    float flickerSway = sin(uTime * 5.2 + yn * 3.0) * 0.018 * yn;
    float xShift = uLean * yn * 0.18 + flickerSway;
    float x = (uv.x - 0.5) - xShift;

    // Multi-frequency upward scrolling distortion
    float n1 = fbm(vec2(x * 4.4, yn * 2.6 - uTime * 2.75));
    float n2 = fbm(vec2(x * 8.2 + 5.1, yn * 4.2 - uTime * 4.1));
    float warp = n1 * 0.11 * (0.25 + yn) + n2 * 0.045 * yn;

    // Organic pinched teardrop profile (broad lower wick -> splitting amber tips)
    float radius = mix(0.155, 0.018, pow(yn, 0.72)) * (1.0 + 0.28 * sin(yn * 3.14159));
    radius *= mix(0.92, 1.24, clamp(uIntensity * 0.45 + uBurst * 0.55, 0.0, 1.0));

    float dist = abs(x + warp) / max(radius, 0.001);
    float body = smoothstep(1.05, 0.12, dist);

    // Base & top smooth soft feathering (prevents any hard canvas edge)
    float baseFade = smoothstep(0.08, 0.22, y);
    float topFade = smoothstep(1.0, 0.52, yn) + 0.18 * smoothstep(0.65, 0.15, dist) * (1.0 - smoothstep(0.7, 0.98, yn));
    float sideFade = smoothstep(0.49, 0.25, abs(uv.x - 0.5));

    float density = clamp(body * baseFade * topFade * sideFade * (0.88 + 0.35 * (n1 + 0.4)), 0.0, 1.0);
    float heat = clamp(density * (1.12 - yn * 0.48) + uBurst * 0.25, 0.0, 1.0);

    // CTIT Fire Palette: Crimson Red Base -> Glowing Orange -> Amber Gold -> Yellow-White Core
    vec3 colRed = vec3(0.933, 0.325, 0.216);    // #EE5337
    vec3 colOrange = vec3(0.953, 0.588, 0.251); // #F39640
    vec3 colAmber = vec3(1.000, 0.800, 0.161);  // #FFCC29
    vec3 colCore = vec3(1.000, 0.972, 0.855);   // #FFF8DA

    vec3 color = mix(colRed, colOrange, smoothstep(0.12, 0.42, heat));
    color = mix(color, colAmber, smoothstep(0.40, 0.72, heat));
    color = mix(color, colCore, smoothstep(0.70, 0.96, heat));

    float alpha = smoothstep(0.06, 0.52, density) * smoothstep(0.98, 0.82, y);
    gl_FragColor = vec4(color * alpha, alpha);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function WebGLTorchFire({
  active,
  reducedMotion,
  fireControlRef,
  stageElRef,
  onWebGLStatus,
}: WebGLTorchFireProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion) {
      onWebGLStatus?.(false);
      return;
    }

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });

    if (!gl) {
      onWebGLStatus?.(false);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      onWebGLStatus?.(false);
      return;
    }

    const prog = gl.createProgram();
    if (!prog) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      onWebGLStatus?.(false);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      onWebGLStatus?.(false);
      return;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(prog, "aPosition");
    const uTime = gl.getUniformLocation(prog, "uTime");
    const uIntensity = gl.getUniformLocation(prog, "uIntensity");
    const uLean = gl.getUniformLocation(prog, "uLean");
    const uBurst = gl.getUniformLocation(prog, "uBurst");

    onWebGLStatus?.(true);

    const syncSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(2, Math.round(rect.width * dpr));
      const targetH = Math.max(2, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(canvas);

    let rafId = 0;
    const t0 = performance.now();

    const frame = (now: number) => {
      if (!active || document.visibilityState === "hidden") return;

      const t = (now - t0) * 0.001;
      const ctrl = fireControlRef.current;
      // Natural organic flicker synced out to CSS custom property for gold lighting
      const flickerWave =
        0.92 +
        0.09 * Math.sin(t * 7.4) +
        0.06 * Math.sin(t * 13.1 + 1.1) +
        ctrl.burst * 0.35;
      if (stageElRef.current) {
        stageElRef.current.style.setProperty(
          "--ctit-fire-lux",
          (flickerWave * Math.min(1.45, Math.max(0.75, ctrl.intensity))).toFixed(3)
        );
      }

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      gl.uniform1f(uTime, t);
      gl.uniform1f(uIntensity, ctrl.intensity * flickerWave);
      gl.uniform1f(uLean, ctrl.lean);
      gl.uniform1f(uBurst, ctrl.burst);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      rafId = requestAnimationFrame(frame);
    };

    if (active) {
      rafId = requestAnimationFrame(frame);
    }

    const onVis = () => {
      cancelAnimationFrame(rafId);
      if (active && document.visibilityState === "visible") {
        rafId = requestAnimationFrame(frame);
      }
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVis);
      ro.disconnect();
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [active, reducedMotion, fireControlRef, stageElRef, onWebGLStatus]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute z-30"
      style={{
        left: "35.5%",
        top: "5.2%",
        width: "29%",
        height: "33.5%",
      }}
    />
  );
}
