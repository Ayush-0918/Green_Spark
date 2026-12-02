import Image from "next/image";

interface BrandLogosProps {
  compact?: boolean;
}

/**
 * Clean white institutional logo plate with a soft 1px ink hairline, generous
 * clear space, and a thin hairline divider preserving official CT Group & IIC marks.
 */
export function BrandLogos({ compact = false }: BrandLogosProps) {
  const ctHeight = compact ? 38 : 48;
  const ctWidth = Math.round(ctHeight * (1024 / 662));
  const iicSize = compact ? 44 : 54;

  return (
    <div className="inline-flex items-center gap-2 sm:gap-4 bg-white px-2.5 sm:px-4 py-1.5 sm:py-2 border border-ink/15 min-w-0 max-w-full">
      <div className="shrink-0 flex items-center">
        <Image
          src="/brand/ct-group-logo.jpg"
          alt="CT Group of Institutions official logo"
          width={ctWidth}
          height={ctHeight}
          quality={95}
          sizes="(max-width: 640px) 68px, 88px"
          className={
            compact
              ? "h-7 sm:h-9 w-auto object-contain"
              : "h-9 sm:h-12 w-auto object-contain"
          }
          priority
        />
      </div>

      <span aria-hidden="true" className="h-6 sm:h-7 w-px bg-ink/15 shrink-0" />

      <div className="shrink-0 flex items-center">
        <Image
          src="/brand/iic-logo.png"
          alt="Institution's Innovation Council (Ministry of Education Initiative) official logo"
          width={iicSize}
          height={iicSize}
          quality={95}
          sizes="(max-width: 640px) 36px, 54px"
          className={
            compact
              ? "h-8 sm:h-11 w-auto object-contain"
              : "h-10 sm:h-13 w-auto object-contain"
          }
          priority
        />
      </div>
    </div>
  );
}
