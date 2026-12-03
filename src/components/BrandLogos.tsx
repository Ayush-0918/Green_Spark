import Image from "next/image";
import "./ctit/ctit.css";

interface BrandLogosProps {
  compact?: boolean;
}

/**
 * Clean white institutional logo plate with crisp ink hairline borders and dividers
 * preserving exact proportions of CT Institute of Technology (CTIT), CT Group 30+ Years,
 * and Institution's Innovation Council (IIC) official marks, plus a subtle living flame
 * glow on the CTIT torch tip.
 */
export function BrandLogos({ compact = false }: BrandLogosProps) {
  const ctitHeight = compact ? 44 : 56;
  const ctitWidth = Math.round(ctitHeight * (1024 / 906));
  const ct30Height = compact ? 44 : 56;
  const ct30Width = Math.round(ct30Height * (1024 / 512));
  const iicHeight = compact ? 44 : 56;
  const iicWidth = Math.round(iicHeight * (736 / 520));

  return (
    <div className="inline-flex items-center gap-1.5 sm:gap-3.5 bg-white px-2 sm:px-3.5 py-1.5 border border-ink/30 shadow-[2px_2px_0_0_rgba(10,31,21,0.08)] min-w-0 max-w-full">
      <div className="ctit-nav-logo-wrap relative shrink-0 flex items-center">
        <Image
          src="/brand/ctit-logo.png"
          alt="CT Institute of Technology (CTIT), Punjab official logo"
          width={ctitWidth}
          height={ctitHeight}
          quality={95}
          sizes="(max-width: 640px) 44px, 64px"
          className={
            compact
              ? "h-8 sm:h-11 w-auto object-contain"
              : "h-10 sm:h-14 w-auto object-contain"
          }
          priority
        />
        {/* Subtle live torch-tip flame pulse & hover glow aligned to CTIT torch */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 32"
          className="pointer-events-none ctit-nav-flame-overlay absolute left-[44%] top-[16%] w-[12%] h-[21%]"
        >
          <path
            d="M12 2 C17 10 21 17 19 25 C17 29 14 31 12 31 C9 31 6 28 5 23 C4 17 8 10 12 2 Z"
            fill="#FF9838"
            fillOpacity="0.65"
          />
          <path
            d="M12 10 C15 16 16 22 14 27 C13 29 12 30 11 29 C9 26 9 19 12 10 Z"
            fill="#FFF3B8"
            fillOpacity="0.85"
          />
        </svg>
      </div>

      <span aria-hidden="true" className="h-6 sm:h-9 w-px bg-ink/20 shrink-0" />

      <div className="shrink-0 flex items-center">
        <Image
          src="/brand/ct-30-years.jpg"
          alt="CT Group 30+ Years of Career Transformation — Trust That Stands emblem"
          width={ct30Width}
          height={ct30Height}
          quality={95}
          sizes="(max-width: 640px) 72px, 112px"
          className={
            compact
              ? "h-7 sm:h-11 w-auto object-contain"
              : "h-9 sm:h-14 w-auto object-contain"
          }
          priority
        />
      </div>

      <span aria-hidden="true" className="h-6 sm:h-9 w-px bg-ink/20 shrink-0" />

      <div className="shrink-0 flex items-center">
        <Image
          src="/brand/iic-logo-official.jpg"
          alt="Institution's Innovation Council (IIC) official logo"
          width={iicWidth}
          height={iicHeight}
          quality={95}
          sizes="(max-width: 640px) 48px, 76px"
          className={
            compact
              ? "h-7 sm:h-11 w-auto object-contain"
              : "h-9 sm:h-14 w-auto object-contain"
          }
          priority
        />
      </div>
    </div>
  );
}
