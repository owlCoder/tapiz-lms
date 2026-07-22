# Tapiz Landing — Design Rules

Visual language for the public ecosystem landing page. Lives in
[`styles/effects.css`](./styles/effects.css), scoped under `.lp-page`.

> **This page deliberately does not follow the rest of Tapiz's dark-first, cyan/lime
> brand system** (see root `CLAUDE.md` / `DESIGN-GUIDELINES.md`). Per explicit user
> request it mirrors the **gitlab.com homepage design** (adapted from GitLab's
> MIT-licensed site source; all content, product names and logos are Tapiz). This is
> a one-off choice for this page only, not a new ecosystem-wide token set. Light is
> the default for `.lp-page`; dark stays available via the existing app-wide toggle
> (`html.dark`). Every local token still has both variants — never hardcode colors
> inline.

## 1. Tokens (foundation, local to `.lp-page`)

| Purpose | Tokens |
|---|---|
| Ink scale (dark fills) | `--lp-ink` (`#171321`), `--lp-ink-2` (`#1f1c2e`, dark cards), `--lp-ink-3` (`#312e3f`, dark-card hover) |
| Accents | `--lp-orange` (`#fc6d26`, icon/number accent), `--lp-orange-deep` (`#e24329`), `--lp-purple` (`#7759c2`, link hover), `--lp-purple-soft` (`#a989f5`) |
| Pastel tints | `--lp-tint-1` (`#f6f3fe`), `--lp-tint-2` (`#eee7fd`), `--lp-pink` (`#ffd4d8`) — CTA band + stack-card visuals |
| Surfaces | `--lp-bg` (white / `--color-ink-000` in dark), `--lp-surface`, `--lp-surface-hi` (`#f2f1f5`), `--lp-hero-base` (`#f3f1f6` light / `--lp-ink-2` dark — hero cosmos base; the interactive starfield/planets are painted on `<canvas>` in `HeroCosmos.tsx` and themed via the `--lp-cosmos-*` tokens) |
| Text | `--lp-text` (= ink), `--lp-muted` (`#74717a`), `--lp-muted-2`; on dark fills: `--lp-on-dark`, `--lp-on-dark-muted` (`#d1d0d3`) |
| Borders | `--lp-border` (`#e8e7eb`), `--lp-border-hi` (`#d1d0d3`) |
| Fonts | `--font-display` / `--font-body` — unchanged from the rest of Tapiz (stand-in for the reference's proprietary sans) |

Radii: `--lp-radius-sm: 4px` (buttons), `--lp-radius: 20px` (cards), `--lp-radius-lg: 36px` (hero card).

## 2. Scale & rhythm

- `--lp-max: 1280px` · `--lp-pad: clamp(1.1rem, 4vw, 2rem)` · `--lp-gap: clamp(1rem, 2vw, 1.5rem)`
- Section vertical rhythm: `--lp-section-y: clamp(3rem, 5vw, 4.75rem)` so the page stays generous without leaving empty viewport-sized gaps.
- Container: `width: min(100% - 2*pad, max); margin-inline: auto`

## 3. Signature patterns (mirrored section anatomy)

- **Hero**: a two-column cosmos composition. The left panel owns the complete LMS
  proposition and conversion actions; the right rail stacks two compact proof cards.
  At tablet width the proof cards sit side by side, and on mobile all panels stack.
  Keep the initial viewport useful by preventing narrow proof cards from forcing an
  excessively tall hero.
- **Trust band**: grayscale logo **marquee** (20s linear scroll, edge fade via
  `mask-image`, pauses on hover/focus and under reduced motion).
- **Features**: **sticky stacking cards** (`position: sticky`, `top: 120px + index*20px`),
  white 16px cards with top shadow, left copy (orange icon → h3 → muted body →
  secondary button), right pastel purple→pink gradient visual.
- **Ecosystem**: **hub & spoke list** — a featured LMS card left (pastel
  tint-1→tint-2 gradient, purple "flagship" pill badge, 36px logo tile,
  vertically centered content, "Otvori" button `.lp-eco-open` inverts to an
  ink fill on hover) beside a bordered `--lp-surface` row-list of the other
  7 products (`.lp-eco-list`/`.lp-eco-row`) — each row is a compact
  logo + name + description + trailing chevron, divided by `--lp-border`,
  hover shifts padding-left and tints the name/chevron in that product's
  brand accent (`--eco-accent`, set inline per row from `TAPIZ_PRODUCTS`).
  Collapses to a single stacked column ≤1024px; rows wrap the description
  to its own line ≤640px.
- **Stats band**: full-bleed `--lp-ink` section with an 18px dot grid; `--lp-ink-2`
  cards that scale 1.05 on hover and flip the big number to orange.
- **Pricing**: 3 plan cards (Starter/Pro/Campus) sourced from the shared
  `landing:pricing.plans.*` locale block (also consumed by the in-app
  `UpgradePlanDialog`/`PlanStatusCard` via `usePlanData` — **do not delete it
  again**); bordered surface cards, Pro highlighted with a purple ring + soft
  purple shadow and a floating pill badge, purple check bullets, full-width CTA
  buttons pinned to the card bottom.
- **FAQ**: two-column — sticky intro copy left (eyebrow/title/description),
  right a single rounded `--lp-surface` card of accordion rows separated by
  `--lp-border` dividers; question turns purple on hover, open state rotates a
  purple plus-circle 45°. Collapses to one column ≤900px.
- **CTA card**: a rounded-36px inset card (bookend of the hero) with the pastel
  gradient (`#eee7fd → #f6f3fe → #ffd4d8`), pill eyebrow, ink display heading,
  primary + tertiary buttons, purple check bullet row, and soft orange/purple
  radial glows clipped inside the card corners.

## 4. Buttons

- Small radius (`--lp-radius-sm: 4px`), bold label, 300ms ease transitions. No
  offset-shadow hover signature (that's the *other* Tapiz products' brand rule).
- **Primary**: filled `--lp-ink`, white text — **inverts on hover** (white fill, ink
  text, ink border stays).
- **Secondary**: white fill, thin `--lp-border-hi` border; hover fills `--lp-surface-hi`.
- **Tertiary/ghost**: plain ink text; hover slides in an underline and shifts the
  trailing arrow 6px right.

## 5. Color usage

- Orange (`--lp-accent`) is an **icon/number accent only** — icons on dark cards, stat
  numbers on hover. Never a text or fill color for reading content.
- Purple appears as link hover (`--lp-purple`) and in the pastel tint surfaces.
- Dark fills always use the ink scale with `--lp-on-dark`/`--lp-on-dark-muted` text.

## 6. Section order

Hero (mesh card + overlapping dark cards) → Trust marquee → Features stacking cards →
Ecosystem hub & spokes → Pricing cards → FAQ accordion → CTA gradient band → Footer. (`StatsSection` — the dark
dotted band — was removed from the page per user request; the component and its styles
are kept for potential reuse.)

The hero has a dedicated dark-theme variant: the same warm orange/coral glows at
reduced opacity over an `--lp-ink-2` base, hero copy switches to `--lp-text`, the
highlighted headline word uses an orange→purple gradient text clip, and the dark
feature cards gain a subtle `rgba(255,255,255,.1)` border for separation.

## 7. Footer

Dense 5-column layout (brand + Product + Ecosystem + System + Access) on plain white,
links turn purple + underline on hover.

## 8. Auth / legal pages reuse

`LegalPageScaffold.tsx` (privacy policy, terms of service) reuses the navbar shell
classes directly — `.lp-header`, `.lp-container`, `.lp-nav-shell`, `.lp-nav-actions`,
`.lp-lang`, `.lp-icon-button` — and the `Brand` primitive. These class names are a
stable contract; keep them defined in `effects.css` even as the rest of the visual
system evolves.
