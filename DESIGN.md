# DESIGN.md — GREEN SPARK 2026

## 1. Editorial & Visual Philosophy
GREEN SPARK 2026 is designed as a **printed environmental-technology field journal crossed with a precision software instrument**. It rejects generic rounded-card SaaS templates, purple/blue gradients, and decorative clutter in favor of deliberate editorial structure, high-contrast typography, and disciplined spatial rhythm.

## 2. Principles Studied from Reference Sites
- **Linear (`linear.app`)**: Precision spacing, clear typographic hierarchy (tight display tracking paired with crisp grotesk body), restrained 200–400ms motion, and high-contrast light/dark bands.
- **Stripe (`stripe.com`)**: Depth achieved through layered planes, hairline borders, and interactive diagrams rather than heavy drop shadows.
- **Vercel (`vercel.com`)**: Exposed 12-column grid with 1px structural hairlines, monochrome discipline, and sharp 0–6px corners.
- **Raycast (`raycast.com`) & Arc (`arc.net`)**: Tactile micro-interactions (offset solid shadows on primary actions, responsive hover states) inside a strict system.
- **Rivian (`rivian.com`) & Patagonia (`patagonia.com`)**: Credible, grounded environmental storytelling with zero greenwashing clichés or invented metrics.
- **Aesop (`aesop.com`) & Kinfolk**: Editorial restraint, generous whitespace, and expressive serif headlines with selective italic emphasis.
- **Oatly & Ecosia**: Distinctive, confident sustainability voice that feels authored rather than corporate.
- **Awwwards / Locomotive / Studio Freight**: Purposeful scroll reveals, asymmetric offsets, oversized section numerals, and `transform`/`opacity`-only motion.

## 3. Colour System
| Token | Hex | Role |
|---|---|---|
| `--color-paper` | `#FCFCF5` | Primary background (~65–70% surface area) |
| `--color-mint` | `#F5FAF5` | Alternate editorial bands |
| `--color-sage` | `#DDEBDD` | Soft panels, table headers, botanical fills |
| `--color-emerald` | `#248A57` | Interactive links, focus rings, chart accents |
| `--color-forest` | `#123D2B` | Display headlines, dark contrast bands (~20%) |
| `--color-ink` | `#0A1F15` | Body text, 1px hairline rules, heavy borders, footer |
| `--color-charcoal` | `#172B21` | Secondary body copy on light surfaces |
| `--color-lime` | `#C5E86C` | Sharp CTA fill, active badges, highlights (<8%) |

## 4. Typography & Scale
- **Display**: `Fraunces` (editorial serif, `next/font/google`), tight tracking (`-0.03em`), with italic emphasis on one key phrase per headline. Hero scale: `clamp(3.25rem, 7vw, 7.75rem)`.
- **UI / Body**: `Manrope` (precise grotesk, `next/font/google`), 60–70ch measure for editorial copy.
- **Labels / Metadata**: `JetBrains Mono` (`next/font/google`), uppercase, `0.08em–0.14em` tracking, used for `01 — CATEGORIES`, countdowns, reference IDs, and tabular data.

## 5. Layout & Illustration Grammar
- 12-column grid with 1px `ink` hairlines, numbered sections (`01` through `07`), and asymmetric splits so no two adjacent sections share a layout.
- Corner radius: `0px` to `4px` (near-square). Offset solid shadows (`4px 4px 0 #0A1F15`) on primary CTAs.
- Custom 1.5px-stroke botanical SVG illustrations (leaf venation, seed pods, fern fronds, root systems) and subtle contour-line topography (<4% opacity). Zero stock photos, zero emoji, zero repeated icon-in-circle grids.
