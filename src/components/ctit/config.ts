/**
 * CTIT Emblem Reveal Configuration & Measured Vector Geometry
 * Coordinates extracted directly from public/brand/ctit-logo.png (1024 x 906).
 */

export const CTIT_REVEAL_CONFIG = {
  /** Desktop ScrollTrigger pin scroll distance in viewport-height percentage */
  scrollLengthVh: 300,
  /** Set false to turn off desktop GSAP pinning while keeping auto-play sequence */
  enableDesktopPinning: true,
  /** Master explosion amplitude multiplier (1.0 = default dramatic blast) */
  shatterStrength: 1.0,
  /** Deterministic PRNG seed so every visitor gets identical 3D scatter choreography */
  prngSeed: 20261204,
  /** Duration (seconds) of quick click-to-replay time-based animation */
  replayDurationSec: 4.1,
  /** Colors matched to CTIT official crest & Green Spark site palette */
  colors: {
    stageBg: "#0B1F17",
    paper: "#FCFCF5",
    lime: "#C5E86C",
    goldBright: "#FFE47A",
    goldMid: "#FFCB29",
    goldDeep: "#C98B14",
    blueLight: "#2B69B6",
    blueMid: "#21559B",
    blueDark: "#112B59",
    ribbonCenter: "#1D3668",
    ribbonWing: "#224B8E",
    ribbonFold: "#0E2144",
    nibDark: "#373435",
    nibBlack: "#1E1C1D",
    flameRed: "#EE5337",
    flameOrange: "#F39640",
    flameCore: "#FFF4C2",
  },
  particles: {
    desktopEmbers: 44,
    mobileEmbers: 18,
    fuseSparks: 16,
  },
} as const;

/** Exact center and radii measured from public/brand/ctit-logo.png (1024x906) */
export const CTIT_VIEWBOX_W = 1024;
export const CTIT_VIEWBOX_H = 906;
export const CTIT_CX = 512;
export const CTIT_CY = 398;
export const CTIT_R_OUTER = 396;
export const CTIT_R_GOLD_IN = 385;
export const CTIT_R_BLUE_IN = 269;
export const CTIT_R_DISC = 267.5;

export interface ExplodeSpec {
  id: string;
  depth: number; // 0 = farthest back, 1 = nearest front
  tx: number;
  ty: number;
  tz: number;
  rx: number;
  ry: number;
  rz: number;
}

/** Deterministic Mulberry32 generator */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Helper to generate SVG circular annulus arc segment between degrees a1..a2 */
export function describeAnnularArc(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  degStart: number,
  degEnd: number
): string {
  const rad = (d: number) => (d * Math.PI) / 180;
  const x1 = cx + rOuter * Math.cos(rad(degStart));
  const y1 = cy + rOuter * Math.sin(rad(degStart));
  const x2 = cx + rOuter * Math.cos(rad(degEnd));
  const y2 = cy + rOuter * Math.sin(rad(degEnd));
  const x3 = cx + rInner * Math.cos(rad(degEnd));
  const y3 = cy + rInner * Math.sin(rad(degEnd));
  const x4 = cx + rInner * Math.cos(rad(degStart));
  const y4 = cy + rInner * Math.sin(rad(degStart));
  const largeArc = Math.abs(degEnd - degStart) > 180 ? 1 : 0;
  return [
    `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
    `L ${x3.toFixed(2)} ${y3.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 0 ${x4.toFixed(2)} ${y4.toFixed(2)}`,
    "Z",
  ].join(" ");
}

/** 6 segments covering full 360 deg (outer ring behind bottom ribbon folds nicely) */
export const RING_SEGMENT_ANGLES: Array<[number, number]> = [
  [-150, -90],
  [-90, -30],
  [-30, 30],
  [30, 90],
  [90, 150],
  [150, 210],
];

/** Exact measured positions of C-T-I-T around blue ring arc (radius ~328px) */
export const CTIT_ARC_LETTERS = [
  { char: "C", x: 275.8, y: 174.6, angle: -46.6 },
  { char: "T", x: 436.9, y: 75.8, angle: -13.1 },
  { char: "I", x: 601.9, y: 85.3, angle: 16.0 },
  { char: "T", x: 747.3, y: 167.1, angle: 45.6 },
] as const;

export interface LeafDef {
  id: string;
  side: "left" | "right";
  pairIndex: number;
  cx: number;
  cy: number;
  rotDeg: number;
  scale: number;
  d: string;
}

/**
 * Generates exact laurel wreath petals positioned at the 17 pixel-measured cluster
 * centroids on each side of the CTIT inner disc (17 left + 17 right = 34 petals).
 */
export function buildLaurelLeaves(): LeafDef[] {
  // Ordered bottom-to-top along stem curve (y decreasing) from PNG cluster measurements
  const leftCenters: Array<[number, number]> = [
    [475.9, 522.5],
    [438.1, 510.4],
    [476.9, 488.7],
    [404.7, 491.2],
    [437.4, 469.9],
    [375.4, 466.0],
    [409.9, 450.5],
    [352.9, 437.0],
    [387.7, 426.8],
    [344.0, 406.6],
    [376.6, 390.3],
    [340.5, 370.4],
    [372.0, 352.4],
    [347.1, 329.6],
    [385.8, 309.4],
    [362.4, 288.0],
    [394.8, 272.7],
  ];

  const makePetalPath = (cx: number, cy: number, deg: number, len = 26, wid = 9.5) => {
    const r = (deg * Math.PI) / 180;
    const cos = Math.cos(r);
    const sin = Math.sin(r);
    const rot = (lx: number, ly: number) =>
      `${(cx + lx * cos - ly * sin).toFixed(1)} ${(cy + lx * sin + ly * cos).toFixed(1)}`;
    // Pointed laurel blade centered at (cx, cy) oriented along deg
    return `M ${rot(-len, 0)} Q ${rot(-len * 0.25, -wid * 1.15)} ${rot(len, 0)} Q ${rot(-len * 0.25, wid * 1.15)} ${rot(-len, 0)} Z`;
  };

  const result: LeafDef[] = [];
  leftCenters.forEach(([lx, ly], idx) => {
    const isOuter = idx % 2 === 1;
    // Outward fan from stem center (approx radius from circle center)
    const baseAngle = Math.atan2(ly - 405, lx - 512) * (180 / Math.PI);
    const leftAngle = isOuter ? baseAngle - 14 : baseAngle + 52;
    const sc = idx === 16 ? 0.92 : 1.0;

    result.push({
      id: `leaf-l-${idx}`,
      side: "left",
      pairIndex: Math.floor(idx / 2),
      cx: lx,
      cy: ly,
      rotDeg: leftAngle,
      scale: sc,
      d: makePetalPath(lx, ly, leftAngle, 22 * sc, 8.6 * sc),
    });

    // Exact horizontal mirror across x = 512
    const rx = CTIT_VIEWBOX_W - lx;
    const rightAngle = 180 - leftAngle;
    result.push({
      id: `leaf-r-${idx}`,
      side: "right",
      pairIndex: Math.floor(idx / 2),
      cx: rx,
      cy: ly,
      rotDeg: rightAngle,
      scale: sc,
      d: makePetalPath(rx, ly, rightAngle, 22 * sc, 8.6 * sc),
    });
  });

  return result;
}

export const LAUREL_LEAVES = buildLaurelLeaves();

/** Compute deterministic seeded 3D explosion vector radiating outward from emblem center */
export function buildExplodeVector(
  id: string,
  originX: number,
  originY: number,
  depth: number,
  rng: () => number,
  strength: number = CTIT_REVEAL_CONFIG.shatterStrength
): ExplodeSpec {
  const dx = originX - CTIT_CX;
  const dy = originY - CTIT_CY;
  const baseAngle = Math.atan2(dy, dx) + (rng() - 0.5) * 0.65;
  const radialBoost = Math.hypot(dx, dy) * 0.72 + 190 + rng() * 340;
  // Outer parts & high-depth front parts blast farther cleanly
  const zSpread = (depth - 0.35) * 620 + (rng() - 0.5) * 280;

  return {
    id,
    depth,
    tx: Math.cos(baseAngle) * radialBoost * strength,
    ty: (Math.sin(baseAngle) * radialBoost - 30) * strength,
    tz: zSpread * strength,
    rx: (rng() - 0.5) * 240,
    ry: (rng() - 0.5) * 260,
    rz: (rng() - 0.5) * 190,
  };
}

/**
 * Four continuous closed outline paths used by SVG getPointAtLength()
 * for the "Frames Burning" glowing fuse trail and flying embers.
 */
export const FUSE_OUTLINE_PATHS = [
  // 1. Outer Gold Seal Ring (r = 392)
  `M ${CTIT_CX} ${CTIT_CY - 392} A 392 392 0 1 1 ${CTIT_CX - 0.1} ${CTIT_CY - 392} Z`,
  // 2. Inner White Disc Gold Trim (r = 268)
  `M ${CTIT_CX} ${CTIT_CY - 268} A 268 268 0 1 1 ${CTIT_CX - 0.1} ${CTIT_CY - 268} Z`,
  // 3. Folded Ribbon Full Perimeter Gold Trim
  "M 200 622 L 824 622 L 824 900 L 200 900 Z",
  // 4. Center [CT] Badge Frame (417, 645 -> 605, 738)
  "M 417 645 L 605 645 L 605 738 L 417 738 Z",
] as const;
