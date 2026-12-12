---
name: "CutMatch AI — Obsidian Diagnostic System"
description: "Dark-mode glassmorphism design system for CutMatch AI featuring deep obsidian surfaces, radial biometric gauges, and neon emerald-cyan accents."
---

## Overview

CutMatch AI is a precision facial-geometry and personal grooming advisor. The interface combines the clinical clarity of an AI biometric scanner with the refined, high-contrast elegance of a modern luxury grooming studio. Built exclusively in dark mode on a deep obsidian canvas (`#0B0E14`), the system uses frosted glassmorphism surfaces, hairline luminous borders, radial diagnostic gauges, and neon emerald-cyan accents to guide users from face-shape analysis to actionable barber instructions.

- **Audience:** Style-conscious men and grooming enthusiasts seeking data-backed haircut and beard recommendations, as well as barbers reading technical clipper-guard specs.
- **Design Style:** Dark-mode Glassmorphism + Precision Telemetry UI (frosted translucent cards, subtle glowing borders, radial progress rings, crisp tabular metrics).

## Colors

The palette is anchored in a deep obsidian ground (`#0B0E14`) and elevated charcoal-slate glass containers, paired with neon emerald (`#10B981` / `#4EDEA3`) for primary AI actions and match scores, and electric cyan (`#06B6D4` / `#4CD7F6`) for secondary biometric telemetry. Semantic crimson-rose (`#FFB4AB` on `#93000A` / `#3B1219`) is reserved strictly for "Styles to Avoid" warnings and destructive states.

```yaml
colors:
  emerald: "#10B981"
  cyan: "#06B6D4"
  primary: "#4EDEA3"
  on-primary: "#003824"
  primary-container: "#10B981"
  on-primary-container: "#002113"
  secondary: "#4CD7F6"
  on-secondary: "#003640"
  secondary-container: "#06B6D4"
  on-secondary-container: "#001F26"
  tertiary: "#FFB3AF"
  on-tertiary: "#650911"
  tertiary-container: "#93000A"
  on-tertiary-container: "#FFDAD7"
  error: "#FFB4AB"
  on-error: "#690005"
  error-container: "#93000A"
  on-error-container: "#FFDAD6"
  background: "#0B0E14"
  on-background: "#E1E2EB"
  surface: "#10131A"
  surface-dim: "#0B0E14"
  surface-bright: "#272C37"
  surface-container-lowest: "#0B0E14"
  surface-container-low: "#141821"
  surface-container: "#191E28"
  surface-container-high: "#222834"
  surface-container-highest: "#2C3342"
  on-surface: "#E1E2EB"
  surface-variant: "#26332C"
  on-surface-variant: "#A9B4C2"
  outline: "#86948A"
  outline-variant: "#2E3646"
  inverse-surface: "#E1E2EB"
  inverse-on-surface: "#191C22"
  inverse-primary: "#006C49"
  shadow: "#000000"
  scrim: "#000000"
```

## Typography

A three-role technical type system pairs **Wix Madefor Display** for confident geometric headlines, **Instrument Sans** for crisp UI and body copy, and **Red Hat Mono** for biometric ratios, confidence percentages, clipper guard numbers, and scan timestamps. All numerical metrics use `tabular-nums` for vertical alignment.

```yaml
typography:
  display-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 52px
    fontWeight: 700
    lineHeight: 58px
    letterSpacing: -1px
  display-lg-mobile:
    fontFamily: "Wix Madefor Display"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Wix Madefor Display"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Wix Madefor Display"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.25px
  title-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-lg:
    fontFamily: "Red Hat Mono"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.25px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

The application uses a **Fixed-Max-Width Grid** (1280px max width with 24px–32px horizontal page padding) on desktop viewports, collapsing cleanly to a single-column **Fluid Grid** (16px page padding) on mobile. A strict 4px/8px spatial rhythm separates component-internal padding (`gutter-sm`, `gutter-md`) from layout section gaps (`gutter-xl`, `section`).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Depth is achieved through **Frosted Glassmorphism** and **Tonal Surface Layering** rather than heavy drop shadows. Primary cards sit on `surface-container` with `backdrop-blur-md` and `1px` translucent `outline-variant` borders. Active diagnostic panels and primary CTAs receive a subtle emerald-cyan outer glow (`shadow-glow-emerald` / `shadow-glow-cyan`), while modals float above a dimmed `scrim` backdrop on `surface-container-high`.

## Shapes

The shape language pairs generous, modern architectural curves on containers (`lg`: 16px, `xl`: 24px) with crisp pill geometry (`full`: 9999px) for hair-type selectors, beard preference chips, match confidence badges, and primary action buttons.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and biometric. Pill toggles and hover states respond within `120ms`, modal overlays and language switches ease in over `220ms`, and radial SVG diagnostic gauges sweep smoothly on load. All animations honor `prefers-reduced-motion` and animate only `transform`, `opacity`, and color.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
  gauge-sweep:
    duration: 600ms
    delay: 80ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Precision-led, encouraging, and practical—like a master barber paired with computer vision. Avoids hype or buzzwords.
- **Capitalisation:** Title Case for navigation items, screen titles, and primary CTA buttons; Sentence case for diagnostic explanations and barber instructions.
- **Terminology:** Always use "Face Shape", "Confidence Score", "Clipper Guard", and "Scan Quota".
- **Numbers & units:** Percentages use whole numbers (`92% Oval Match`), clipper guards use `#1.5` / `4.5 mm`, and ratios use `1.42 : 1`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
