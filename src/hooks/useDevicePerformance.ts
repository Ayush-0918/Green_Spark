"use client";

import { useSyncExternalStore } from "react";
import { useReducedMotion } from "./useReducedMotion";

export interface DevicePerformanceProfile {
  reducedMotion: boolean;
  isLowPower: boolean;
  isCoarsePointer: boolean;
  shouldSimplifyMotion: boolean;
}

const COARSE_QUERY = "(pointer: coarse)";

function subscribeCoarse(cb: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia(COARSE_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function getCoarseSnapshot(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia(COARSE_QUERY).matches;
}

const emptySubscribe = () => () => {};

function getLowPowerSnapshot(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const lowMem = typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4;
  const lowCpu =
    typeof nav.hardwareConcurrency === "number" &&
    nav.hardwareConcurrency <= 4;
  return lowMem || lowCpu;
}

export function useDevicePerformance(): DevicePerformanceProfile {
  const reducedMotion = useReducedMotion();
  const isCoarsePointer = useSyncExternalStore(
    subscribeCoarse,
    getCoarseSnapshot,
    () => false
  );
  const isLowPower = useSyncExternalStore(
    emptySubscribe,
    getLowPowerSnapshot,
    () => false
  );

  return {
    reducedMotion,
    isLowPower,
    isCoarsePointer,
    shouldSimplifyMotion: reducedMotion || isLowPower || isCoarsePointer,
  };
}
