"use client";

import { useId } from "react";
import {
  CTIT_ARC_LETTERS,
  CTIT_CX,
  CTIT_CY,
  CTIT_R_BLUE_IN,
  CTIT_R_DISC,
  CTIT_R_GOLD_IN,
  CTIT_R_OUTER,
  CTIT_REVEAL_CONFIG,
  CTIT_VIEWBOX_H,
  CTIT_VIEWBOX_W,
  FUSE_OUTLINE_PATHS,
  LAUREL_LEAVES,
  RING_SEGMENT_ANGLES,
  buildExplodeVector,
  createSeededRng,
  describeAnnularArc,
  type ExplodeSpec,
} from "./config";

interface CtitEmblemSvgProps {
  compactMobile: boolean;
  showFallbackFlame: boolean;
}

function explodeProps(spec: ExplodeSpec, group: string) {
  return {
    "data-piece": spec.id,
    "data-group": group,
    "data-depth": spec.depth.toFixed(2),
    "data-tx": spec.tx.toFixed(1),
    "data-ty": spec.ty.toFixed(1),
    "data-tz": spec.tz.toFixed(1),
    "data-rx": spec.rx.toFixed(1),
    "data-ry": spec.ry.toFixed(1),
    "data-rz": spec.rz.toFixed(1),
  };
}

export function CtitEmblemSvg({
  compactMobile,
  showFallbackFlame,
}: CtitEmblemSvgProps) {
  const uid = useId().replace(/:/g, "");
  const rng = createSeededRng(CTIT_REVEAL_CONFIG.prngSeed);

  const goldArcExplodes = RING_SEGMENT_ANGLES.map((pair, idx) => {
    const midDeg = (pair[0] + pair[1]) / 2;
    const rad = (midDeg * Math.PI) / 180;
    return buildExplodeVector(
      `gold-arc-${idx}`,
      CTIT_CX + 390 * Math.cos(rad),
      CTIT_CY + 390 * Math.sin(rad),
      0.16,
      rng
    );
  });

  const blueArcExplodes = RING_SEGMENT_ANGLES.map((pair, idx) => {
    const midDeg = (pair[0] + pair[1]) / 2;
    const rad = (midDeg * Math.PI) / 180;
    return buildExplodeVector(
      `blue-arc-${idx}`,
      CTIT_CX + 330 * Math.cos(rad),
      CTIT_CY + 330 * Math.sin(rad),
      0.26,
      rng
    );
  });

  const arcLetterExplodes = CTIT_ARC_LETTERS.map((item, idx) =>
    buildExplodeVector(`arc-letter-${idx}`, item.x, item.y, 0.44, rng)
  );

  const dotExplodes = [
    buildExplodeVector("dot-left", 186.5, 442.5, 0.44, rng),
    buildExplodeVector("dot-right", 837.5, 442.5, 0.44, rng),
  ];

  const discExplode = buildExplodeVector("inner-disc", CTIT_CX, CTIT_CY, 0.32, rng);

  // Laurel leaves: 34 individual leaves on desktop; grouped pairs (18 groups) on small screens for 60fps
  const leafGroups = compactMobile
    ? Array.from({ length: 18 }, (_, pairIdx) => {
        const items = LAUREL_LEAVES.filter(
          (l) => (l.side === "left" ? 0 : 1) * 9 + Math.floor(l.pairIndex) === pairIdx
        );
        const ref = items[0] ?? LAUREL_LEAVES[pairIdx];
        return {
          key: `pair-${pairIdx}`,
          leaves: items.length > 0 ? items : [ref],
          explode: buildExplodeVector(
            `leaf-pair-${pairIdx}`,
            ref.cx,
            ref.cy,
            0.56,
            rng
          ),
        };
      })
    : LAUREL_LEAVES.map((leaf) => ({
        key: leaf.id,
        leaves: [leaf],
        explode: buildExplodeVector(leaf.id, leaf.cx, leaf.cy, 0.56, rng),
      }));

  const berryExplode = buildExplodeVector("laurel-berry", CTIT_CX, 513, 0.58, rng);

  const nibExplodes = [
    buildExplodeVector("nib-crown", CTIT_CX, 344, 0.65, rng),
    buildExplodeVector("nib-collar", CTIT_CX, 380, 0.67, rng),
    buildExplodeVector("nib-tip", CTIT_CX, 446, 0.70, rng),
  ];

  const punjabPos = [414, 452, 488, 518, 548, 586];
  const punjabLetters = ["P", "u", "n", "j", "a", "b"].map((ch, idx) => {
    const x = punjabPos[idx];
    return {
      ch,
      x,
      y: 604,
      explode: buildExplodeVector(`punjab-${idx}`, x, 604, 0.74, rng),
    };
  });

  const wingLeftExplode = buildExplodeVector("wing-left", 110, 690, 0.78, rng);
  const wingRightExplode = buildExplodeVector("wing-right", 914, 690, 0.78, rng);
  const ribbonCenterExplode = buildExplodeVector("ribbon-center", CTIT_CX, 760, 0.84, rng);

  const ctBoxExplode = buildExplodeVector("ct-box", 511, 691, 0.90, rng);
  const ctGlyphCExplode = buildExplodeVector("ct-c", 464, 691, 0.94, rng);
  const ctGlyphTExplode = buildExplodeVector("ct-t", 558, 691, 0.94, rng);

  const instText = "INSTITUTE OF";
  const instPos = [342, 372, 405, 434, 464, 495, 526, 558, 588, 618, 646, 680];
  const instLetters = instText.split("").map((ch, idx) => {
    const x = instPos[idx];
    return {
      ch,
      x,
      y: 787,
      explode: buildExplodeVector(`inst-${idx}`, x, 787, 0.96, rng),
    };
  });

  const techText = "TECHNOLOGY";
  const techLetters = techText.split("").map((ch, idx) => {
    const x = 250 + idx * 58;
    return {
      ch,
      x,
      y: 866,
      explode: buildExplodeVector(`tech-${idx}`, x, 866, 1.0, rng),
    };
  });

  return (
    <svg
      viewBox={`0 0 ${CTIT_VIEWBOX_W} ${CTIT_VIEWBOX_H}`}
      className="w-full h-auto overflow-visible select-none"
      role="img"
      aria-label="CT Institute of Technology, Punjab official emblem with living torch flame"
    >
      <defs>
        {/* Multi-stop metallic gold gradient */}
        <linearGradient id={`${uid}-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFE98A" />
          <stop offset="28%" stopColor="#FFCB29" />
          <stop offset="56%" stopColor="#F5B418" />
          <stop offset="82%" stopColor="#FFF0A8" />
          <stop offset="100%" stopColor="#C88712" />
        </linearGradient>

        {/* Gold leaf warm metallic */}
        <linearGradient id={`${uid}-leaf`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFE168" />
          <stop offset="55%" stopColor="#FFC826" />
          <stop offset="100%" stopColor="#D69A10" />
        </linearGradient>

        {/* Blue outer seal ring glossy gradient */}
        <radialGradient id={`${uid}-blue-ring`} cx="45%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#2C6BB8" />
          <stop offset="55%" stopColor="#1E4F94" />
          <stop offset="100%" stopColor="#123163" />
        </radialGradient>

        {/* White inner disc radial depth */}
        <radialGradient id={`${uid}-disc`} cx="50%" cy="42%" r="60%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="85%" stopColor="#F9FBF9" />
          <stop offset="100%" stopColor="#ECEFEB" />
        </radialGradient>

        {/* Glossy folded ribbon gradients */}
        <linearGradient id={`${uid}-ribbon-wing`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#275BA3" />
          <stop offset="55%" stopColor="#1D447D" />
          <stop offset="100%" stopColor="#122B56" />
        </linearGradient>
        <linearGradient id={`${uid}-ribbon-center`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#244885" />
          <stop offset="45%" stopColor="#1D386B" />
          <stop offset="100%" stopColor="#13264D" />
        </linearGradient>

        {/* CT double box gradient */}
        <linearGradient id={`${uid}-ct-sq`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0E72B9" />
          <stop offset="100%" stopColor="#1A2C6B" />
        </linearGradient>

        {/* Dark metallic pen nib */}
        <linearGradient id={`${uid}-nib`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#484546" />
          <stop offset="50%" stopColor="#353233" />
          <stop offset="100%" stopColor="#1A1819" />
        </linearGradient>

        {/* Shimmer overlay sweep clip */}
        <clipPath id={`${uid}-crest-clip`}>
          <circle cx={CTIT_CX} cy={CTIT_CY} r={CTIT_R_OUTER} />
          <rect x="200" y="622" width="624" height="280" rx="2" />
        </clipPath>

        <linearGradient id={`${uid}-shimmer`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="45%" stopColor="#FFF7D4" stopOpacity="0.28" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.52" />
          <stop offset="55%" stopColor="#FFF7D4" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        {/* Fallback SVG flame gradients */}
        <linearGradient id={`${uid}-flame-red`} x1="50%" y1="100%" x2="50%" y2="0%">
          <stop offset="0%" stopColor="#E64A2E" />
          <stop offset="55%" stopColor="#F17B34" />
          <stop offset="100%" stopColor="#FFBC36" />
        </linearGradient>
      </defs>

      {/* LAYER 1: Outer Gold Ring (6 arc segments) */}
      <g className="ctit-fire-reactive-gold">
        {RING_SEGMENT_ANGLES.map(([a1, a2], idx) => (
          <path
            key={`gold-arc-${idx}`}
            {...explodeProps(goldArcExplodes[idx], "outer-gold-arc")}
            className="ctit-piece"
            d={describeAnnularArc(
              CTIT_CX,
              CTIT_CY,
              CTIT_R_OUTER,
              CTIT_R_GOLD_IN,
              a1,
              a2
            )}
            fill={`url(#${uid}-gold)`}
            stroke="#FFF4BD"
            strokeOpacity="0.35"
            strokeWidth="1"
          />
        ))}
      </g>

      {/* LAYER 2: Outer Blue Seal Ring (6 arc segments + inner highlight rim) */}
      <g>
        {RING_SEGMENT_ANGLES.map(([a1, a2], idx) => (
          <path
            key={`blue-arc-${idx}`}
            {...explodeProps(blueArcExplodes[idx], "blue-ring-arc")}
            className="ctit-piece"
            d={describeAnnularArc(
              CTIT_CX,
              CTIT_CY,
              CTIT_R_GOLD_IN - 0.5,
              CTIT_R_BLUE_IN,
              a1,
              a2
            )}
            fill={`url(#${uid}-blue-ring)`}
            stroke="#6DA6EE"
            strokeOpacity="0.24"
            strokeWidth="1.2"
          />
        ))}
      </g>

      {/* LAYER 3: White Inner Disc + Gold Border Rim */}
      <g
        {...explodeProps(discExplode, "inner-disc")}
        className="ctit-piece"
      >
        <circle
          cx={CTIT_CX}
          cy={CTIT_CY}
          r={CTIT_R_DISC}
          fill={`url(#${uid}-disc)`}
          stroke={`url(#${uid}-gold)`}
          strokeWidth="3.5"
        />
        <circle
          cx={CTIT_CX}
          cy={CTIT_CY}
          r={CTIT_R_DISC - 3}
          fill="none"
          stroke="#123D2B"
          strokeOpacity="0.08"
          strokeWidth="1"
        />
      </g>

      {/* LAYER 4: Curved C T I T Letters & 2 Gold Dots */}
      {CTIT_ARC_LETTERS.map((item, idx) => (
        <g
          key={`arc-l-${idx}`}
          {...explodeProps(arcLetterExplodes[idx], "arc-letter")}
          className="ctit-piece"
        >
          <text
            x={item.x}
            y={item.y}
            textAnchor="middle"
            dominantBaseline="central"
            transform={`rotate(${item.angle} ${item.x} ${item.y})`}
            fill="#FFFFFF"
            fontFamily="var(--font-fraunces), Georgia, serif"
            fontSize="74"
            fontWeight="500"
            style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.35))" }}
          >
            {item.char}
          </text>
        </g>
      ))}

      {[
        { cx: 186.5, cy: 442.5, spec: dotExplodes[0] },
        { cx: 837.5, cy: 442.5, spec: dotExplodes[1] },
      ].map((dot, idx) => (
        <circle
          key={`gold-dot-${idx}`}
          {...explodeProps(dot.spec, "gold-dot")}
          className="ctit-piece ctit-fire-reactive-gold"
          cx={dot.cx}
          cy={dot.cy}
          r={22.5}
          fill={`url(#${uid}-gold)`}
          stroke="#FFF4B5"
          strokeWidth="1.5"
        />
      ))}

      {/* LAYER 5: Laurel Wreath Leaves (left + right bottom-up growth) */}
      <g className="ctit-fire-reactive-gold">
        {leafGroups.map((grp) => (
          <g
            key={grp.key}
            {...explodeProps(grp.explode, "laurel-leaf")}
            className="ctit-piece"
          >
            {grp.leaves.map((leaf) => (
              <path
                key={leaf.id}
                d={leaf.d}
                fill={`url(#${uid}-leaf)`}
                stroke="#FFF0A0"
                strokeOpacity="0.45"
                strokeWidth="0.9"
              />
            ))}
          </g>
        ))}

        {/* Bottom center connecting gold berry */}
        <circle
          {...explodeProps(berryExplode, "laurel-leaf")}
          className="ctit-piece"
          cx={CTIT_CX}
          cy={513}
          r={6.5}
          fill="#FFCB29"
          stroke="#373435"
          strokeWidth="1.4"
        />
      </g>

      {/* LAYER 6: Pen Nib Torch (3 distinct crisp vector parts) */}
      <g>
        {/* Part 1: Flared Torch Crown */}
        <path
          {...explodeProps(nibExplodes[0], "nib-part")}
          className="ctit-piece"
          d="M 463 317 L 561 317 L 552 330 L 472 330 Z M 474 333 L 550 333 L 534 370 L 490 370 Z"
          fill={`url(#${uid}-nib)`}
          stroke="#FFFFFF"
          strokeOpacity="0.22"
          strokeWidth="1"
        />
        {/* Part 2: Middle Collar Band */}
        <rect
          {...explodeProps(nibExplodes[1], "nib-part")}
          className="ctit-piece"
          x="488"
          y="375"
          width="48"
          height="11"
          rx="1.5"
          fill={`url(#${uid}-nib)`}
          stroke="#FFE47A"
          strokeOpacity="0.42"
          strokeWidth="1"
        />
        {/* Part 3: Nib Point Body + Keyhole Cutout */}
        <path
          {...explodeProps(nibExplodes[2], "nib-part")}
          className="ctit-piece"
          fillRule="evenodd"
          d="M 493 391 L 531 391 Q 533 424 544 449 L 512 505 L 480 449 Q 491 424 493 391 Z M 512 436 A 6 6 0 1 0 512 448 A 6 6 0 1 0 512 436 Z M 510.7 447 L 513.3 447 L 513.3 503 L 510.7 503 Z"
          fill={`url(#${uid}-nib)`}
          stroke="#D0CFD0"
          strokeOpacity="0.28"
          strokeWidth="1"
        />
      </g>

      {/* LAYER 7: Fallback / Reduced-Motion Vector Flame (kept separate above nib) */}
      <g
        data-fallback-flame
        className={showFallbackFlame ? "opacity-100" : "opacity-0 pointer-events-none"}
        style={{ transition: "opacity 240ms ease" }}
      >
        <g className={showFallbackFlame ? "ctit-svg-flame-animated" : undefined}>
          {/* Back red-orange left flame tongue */}
          <path
            d="M 512 310 C 478 275 470 226 490 190 C 492 214 504 226 516 244 C 503 216 502 184 510 161 C 526 190 546 216 544 256 C 542 284 526 298 512 310 Z"
            fill={`url(#${uid}-flame-red)`}
          />
          {/* Inner amber-gold lick */}
          <path
            d="M 513 308 C 494 282 495 250 509 224 C 514 246 525 258 532 238 C 538 265 530 292 513 308 Z"
            fill="#FFCC29"
          />
          {/* White-hot flame core */}
          <path
            d="M 513 304 C 504 288 506 270 514 256 C 519 272 524 286 513 304 Z"
            fill="#FFF7D6"
          />
        </g>
      </g>

      {/* LAYER 8: "Punjab" Serif Letters on White Disc */}
      {punjabLetters.map((item, idx) => (
        <text
          key={`punjab-${idx}`}
          {...explodeProps(item.explode, "punjab-letter")}
          className="ctit-piece"
          x={item.x}
          y={item.y}
          textAnchor="middle"
          fill="#2B4063"
          fontFamily="var(--font-fraunces), Georgia, serif"
          fontSize="66"
          fontWeight="400"
          letterSpacing="-0.02em"
        >
          {item.ch}
        </text>
      ))}

      {/* LAYER 9: Folded Ribbon Left & Right Wings (behind front center panel) */}
      <g
        {...explodeProps(wingLeftExplode, "ribbon-wing-left")}
        className="ctit-piece"
      >
        <path
          d="M 204 550 L 134 550 L 18 550 Q 6 550 8 564 L 78 710 L 8 824 Q 6 835 18 835 L 204 835 Z"
          fill={`url(#${uid}-ribbon-wing)`}
          stroke={`url(#${uid}-gold)`}
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        {/* 3D dark folded corner flap */}
        <path
          d="M 134 550 L 204 622 L 204 550 Z"
          fill="#0E2144"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
      </g>

      <g
        {...explodeProps(wingRightExplode, "ribbon-wing-right")}
        className="ctit-piece"
      >
        <path
          d="M 820 550 L 890 550 L 1006 550 Q 1018 550 1016 564 L 946 710 L 1016 824 Q 1018 835 1006 835 L 820 835 Z"
          fill={`url(#${uid}-ribbon-wing)`}
          stroke={`url(#${uid}-gold)`}
          strokeWidth="5.5"
          strokeLinejoin="round"
        />
        <path
          d="M 890 550 L 820 622 L 820 550 Z"
          fill="#0E2144"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
      </g>

      {/* LAYER 10: Center Navy Ribbon Panel + Gold Bevel Outline */}
      <g
        {...explodeProps(ribbonCenterExplode, "ribbon-center")}
        className="ctit-piece"
      >
        <rect
          x="200"
          y="622"
          width="624"
          height="279"
          fill={`url(#${uid}-ribbon-center)`}
          stroke={`url(#${uid}-gold)`}
          strokeWidth="6.5"
        />
        {/* Top glossy bevel inner edge */}
        <line
          x1="205"
          y1="628"
          x2="819"
          y2="628"
          stroke="#7CB2FF"
          strokeOpacity="0.28"
          strokeWidth="2"
        />
      </g>

      {/* LAYER 11: Official [C][T] Double Square Box & Letters */}
      <g
        {...explodeProps(ctBoxExplode, "ct-box-bg")}
        className="ctit-piece"
      >
        <rect
          x="417"
          y="645"
          width="92"
          height="92"
          fill={`url(#${uid}-ct-sq)`}
          stroke="#FFFFFF"
          strokeWidth="3.2"
        />
        <rect
          x="513"
          y="645"
          width="92"
          height="92"
          fill={`url(#${uid}-ct-sq)`}
          stroke="#FFFFFF"
          strokeWidth="3.2"
        />
      </g>

      <text
        {...explodeProps(ctGlyphCExplode, "ct-glyph")}
        className="ctit-piece"
        x="463"
        y="692"
        textAnchor="middle"
        dominantBaseline="central"
        fill="#FFFFFF"
        fontFamily="var(--font-manrope), system-ui, sans-serif"
        fontSize="60"
        fontWeight="800"
      >
        C
      </text>
      <text
        {...explodeProps(ctGlyphTExplode, "ct-glyph")}
        className="ctit-piece"
        x="559"
        y="692"
        textAnchor="middle"
        dominantBaseline="central"
        fill="#FFFFFF"
        fontFamily="var(--font-manrope), system-ui, sans-serif"
        fontSize="60"
        fontWeight="800"
      >
        T
      </text>

      {/* LAYER 12: "INSTITUTE OF" + "TECHNOLOGY" Letter-by-Letter */}
      {instLetters.map((item, idx) => (
        <text
          key={`inst-${idx}`}
          {...explodeProps(item.explode, "inst-letter")}
          className="ctit-piece"
          x={item.x}
          y={item.y}
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="var(--font-manrope), system-ui, sans-serif"
          fontSize="43"
          fontWeight="600"
          letterSpacing="0.06em"
        >
          {item.ch}
        </text>
      ))}

      {techLetters.map((item, idx) => (
        <text
          key={`tech-${idx}`}
          {...explodeProps(item.explode, "tech-letter")}
          className="ctit-piece"
          x={item.x}
          y={item.y}
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="var(--font-manrope), system-ui, sans-serif"
          fontSize="82"
          fontWeight="600"
          letterSpacing="0.02em"
        >
          {item.ch}
        </text>
      ))}

      {/* LAYER 13: Specular Gold/White Shimmer Sweep + Ignition Shockwave */}
      <g clipPath={`url(#${uid}-crest-clip)`} className="pointer-events-none">
        <rect
          x="-200"
          y="-40"
          width="360"
          height="1000"
          fill={`url(#${uid}-shimmer)`}
          className="ctit-shimmer-band"
        />
      </g>

      <circle
        data-shockwave-ring
        cx={CTIT_CX}
        cy={245}
        r={24}
        fill="none"
        stroke="#FFCB29"
        strokeWidth="4"
        opacity="0"
        className="pointer-events-none"
      />

      {/* LAYER 14: Hidden Continuous Gold Outlines for SVG getPointAtLength() Fuse */}
      <g aria-hidden="true" className="pointer-events-none" opacity="0">
        {FUSE_OUTLINE_PATHS.map((d, idx) => (
          <path key={`fuse-${idx}`} data-fuse-path={idx} d={d} fill="none" />
        ))}
      </g>
    </svg>
  );
}
