"use client";

import type { EnvironmentalCategory } from "@/config/event";

/**
 * Custom 1.5px-stroke hand-drawn technical/botanical icons for each category.
 * Animates subtly on parent `.group:hover` or `.group:focus-visible` via CSS transforms.
 */
export function CategoryLineIcon({
  category,
  inverted = false,
}: {
  category: EnvironmentalCategory;
  inverted?: boolean;
}) {
  const stroke = inverted ? "#FCFCF5" : "#0A1F15";
  const accent = inverted ? "#C5E86C" : "#248A57";

  switch (category) {
    case "Air Pollution":
      return (
        <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
          <path
            d="M8 22 C8 17.5, 11.5 14, 16 14 C17.5 11, 21 9, 25 10 C29.5 11, 32 14.5, 31.5 18.5 C33.5 19.5, 34 22.5, 31.5 24 L10 24 C8.5 24, 8 23, 8 22 Z"
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <g className="transition-transform duration-300 group-hover:translate-x-1 group-focus-visible:translate-x-1">
            <line x1="9" y1="29" x2="23" y2="29" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="27" cy="29" r="1.4" fill={accent} />
            <line x1="14" y1="33" x2="30" y2="33" stroke={stroke} strokeWidth="1.3" strokeLinecap="round" strokeOpacity="0.6" />
          </g>
        </svg>
      );

    case "Water Pollution":
      return (
        <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
          <path
            d="M20 7 C20 7, 11 17.5, 11 23.5 C11 28.5, 15 32.5, 20 32.5 C25 32.5, 29 28.5, 29 23.5 C29 17.5, 20 7, 20 7 Z"
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M14.5 24.5 Q17.5 22.5 20 24.5 T25.5 24.5"
            stroke={accent}
            strokeWidth="1.5"
            strokeLinecap="round"
            className="transition-transform duration-300 group-hover:translate-y-0.5 group-focus-visible:translate-y-0.5"
          />
          <circle cx="20" cy="18" r="1.5" fill={accent} className="transition-transform duration-300 group-hover:translate-y-1" />
        </svg>
      );

    case "Soil Pollution":
      return (
        <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
          <path d="M6 19 Q13 17 20 19 T34 19" stroke={stroke} strokeWidth="1.5" />
          <path d="M6 25 Q13 23 20 25 T34 25" stroke={accent} strokeWidth="1.5" />
          <path d="M6 31 Q13 29 20 31 T34 31" stroke={stroke} strokeWidth="1.5" strokeOpacity="0.65" />
          <path
            d="M20 19 L20 10 M20 13 C16 12, 15 9, 17 7 M20 14 C24 13, 25 10, 23 8"
            stroke={accent}
            strokeWidth="1.5"
            strokeLinecap="round"
            className="origin-bottom transition-transform duration-300 group-hover:-translate-y-0.5"
          />
        </svg>
      );

    case "Noise Pollution":
      return (
        <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
          <line x1="7" y1="20" x2="7" y2="20" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
          <path
            d="M11 16 L11 24 M16 11 L16 29 M21 8 L21 32 M26 13 L26 27 M31 17 L31 23"
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle
            cx="21"
            cy="20"
            r="14"
            stroke={accent}
            strokeWidth="1.2"
            strokeDasharray="3 4"
            className="origin-center transition-transform duration-500 group-hover:scale-105"
          />
        </svg>
      );

    case "Green Electronics and E-Waste":
      return (
        <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
          <path
            d="M11 29 C11 16, 20 9, 31 9 C31 20, 24 29, 11 29 Z"
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M11 29 L23 17" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="24" cy="16" r="2" fill={accent} />
          <path
            d="M17 23 L17 18 L19 16"
            stroke={stroke}
            strokeWidth="1.25"
            strokeLinecap="round"
            className="transition-transform duration-300 group-hover:translate-x-0.5"
          />
        </svg>
      );

    case "Renewable Energy":
      return (
        <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
          <line x1="20" y1="20" x2="20" y2="34" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          <line x1="14" y1="34" x2="26" y2="34" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
          <g className="origin-[20px_19px] transition-transform duration-700 group-hover:rotate-45 group-focus-visible:rotate-45">
            <path d="M20 19 L20 7" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
            <path d="M20 19 L30 25" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
            <path d="M20 19 L10 25" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
          </g>
          <circle cx="20" cy="19" r="2.2" fill={stroke} />
        </svg>
      );

    case "Waste Management":
      return (
        <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
          <g className="origin-center transition-transform duration-500 group-hover:rotate-12 group-focus-visible:rotate-12">
            <path d="M13 13 L20 7 L27 13" stroke={accent} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M29 19 L31 28 L22 30" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M18 30 L9 28 L11 19" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <circle cx="20" cy="20" r="2.2" fill={accent} />
        </svg>
      );

    case "Sustainable Agriculture":
      return (
        <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
          <g className="origin-bottom transition-transform duration-500 group-hover:rotate-3 group-focus-visible:rotate-3">
            <line x1="20" y1="34" x2="20" y2="9" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
            <path d="M20 16 C15 15, 13 12, 14 9 C17 10, 19 13, 20 16 Z" stroke={accent} strokeWidth="1.4" />
            <path d="M20 16 C25 15, 27 12, 26 9 C23 10, 21 13, 20 16 Z" stroke={accent} strokeWidth="1.4" />
            <path d="M20 24 C15 23, 13 20, 14 17 C17 18, 19 21, 20 24 Z" stroke={stroke} strokeWidth="1.4" />
            <path d="M20 24 C25 23, 27 20, 26 17 C23 18, 21 21, 20 24 Z" stroke={stroke} strokeWidth="1.4" />
          </g>
        </svg>
      );

    case "Climate and Environmental Innovation":
      return (
        <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
          <circle cx="23" cy="19" r="11" stroke={stroke} strokeWidth="1.5" />
          <path d="M15 16 Q23 13 31 17" stroke={accent} strokeWidth="1.25" />
          <path d="M14 23 Q23 26 32 22" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.65" />
          <g className="transition-transform duration-300 group-hover:-translate-y-0.5">
            <line x1="10" y1="10" x2="10" y2="27" stroke={accent} strokeWidth="1.75" strokeLinecap="round" />
            <circle cx="10" cy="29" r="3" stroke={stroke} strokeWidth="1.5" fill={accent} />
          </g>
        </svg>
      );

    case "Other Environmental Solutions":
    default:
      return (
        <svg viewBox="0 0 40 40" className="h-9 w-9" fill="none" aria-hidden="true">
          <path
            d="M20 6 L23.2 16.8 L34 20 L23.2 23.2 L20 34 L16.8 23.2 L6 20 L16.8 16.8 Z"
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinejoin="round"
            className="origin-center transition-transform duration-500 group-hover:rotate-45 group-focus-visible:rotate-45"
          />
          <circle cx="20" cy="20" r="3" fill={accent} />
        </svg>
      );
  }
}
