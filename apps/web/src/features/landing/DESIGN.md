# Tapiz Landing — Design Rules

Visual language for the public ecosystem landing page. Lives in
[`styles/effects.css`](./styles/effects.css), scoped under `.lp-page`.

> **Ground-up redesign (2026-07-22): "Editorial Warmth."** The previous
> system ("Ink Console") was a dark-mode-by-default, Linear/Vercel-style
> SaaS template running on the app's own Ink & Ember design-system tokens.
> The product owner rejected it as generic and asked for zero resemblance
> to that template, with full creative freedom on a brand-new palette used
> ONLY on this page. This is that redesign: an editorial/warm-academic-trust
> register (Arc Browser / Ghost / Anthropic.com / Notion / Khan Academy) —
> cream canvas, black ink text, one disciplined rust/terracotta accent.
> **Light mode ONLY** — there is no dark variant anymore, and the page still
> ignores `data-skin` (same exemption marketing pages already had). Every
> `--lp-*` token below is a hardcoded hex from the locked palette, not a
> design-system alias — this page's colors never resolve through
> `--color-*` DS tokens (contrast the old system, which explicitly aliased
> onto Ink & Ember).

## 1. Palette (locked, hardcoded hex — never DS tokens)

| Token | Hex | Usage |
|---|---|---|
| `--lp-canvas` | `#FBF7EE` | Base page background |
| `--lp-canvas-alt` | `#F3ECDC` | Alternating section band (Trust, Footer, CTA) |
| `--lp-surface` | `#FFFFFF` | Cards |
| `--lp-text` | `#1B1712` | Primary text |
| `--lp-muted` | `#4A443C` | Secondary text |
| `--lp-muted-2` | `#8A8172` | Muted/caption text |
| `--lp-rust` | `#C4501C` | The ONE primary accent (see discipline rule below) |
| `--lp-teal` | `#2F5D50` | Secondary accent — Ecosystem spoke icon tiles ONLY |
| `--lp-border` / `--lp-border-hi` | `#E4DCC8` / `#D2C7AC` | Hairline borders |
| `--lp-error` | `#B3261E` | Error states only (pricing/FAQ edge cases) |
| `--lp-focus-ring` | `#1B1712` | Focus ring color (2px offset, rust ring) |

A handful of legacy `--lp-purple`/`--lp-orange`/`--lp-bg`/`--lp-on-dark`
aliases are kept **only** so the `/integration` sales-page charts and any
other stray call site don't silently break — every one of them now
resolves into the palette above (e.g. `--lp-purple: var(--lp-rust)`), never
into an Ink & Ember DS token. Don't add new call sites using the alias
names; use the real `--lp-rust`/`--lp-teal`/etc. tokens directly.

**Discipline rule (enforced everywhere):** `--lp-rust` may ONLY appear on
primary CTA button fills, link text + underline, the active nav-item
underline, icon-tile fills (max one per section), the hand-drawn underline
mark under one emphasized H2 word, and the pricing "Recommended"
ribbon/border. It is NEVER a body-text color, a large background wash, a
gradient, or a glow/blob. `--lp-teal` is restricted ONLY to the Ecosystem
section's spoke icon tiles (`.lp-eco-row-icon`) — nowhere else on the page.

## 2. Typography

- **Display (Fraunces)**: H1/H2, weight ~480-550,
  `font-variation-settings: "SOFT" 60, "opsz" 72` for a warmer, softened
  serif at display sizes. Loaded via a Google Fonts `<link>` in
  `index.html` (scoped to the `opsz`/`wght`/`SOFT` axes actually used) —
  the app's other font, Inter Variable, is self-hosted via `@font-face` in
  `@tapizlabs/ui` because it's used on every authenticated screen; shipping
  and maintaining self-hosted woff2 files for a single-route display font
  wasn't worth it, so Fraunces is the one deliberate exception to the
  self-hosted-fonts pattern.
- **Body (Inter Variable)**: unchanged, same as the rest of the app.
- Scale: H1 `clamp(2.75rem, 5vw, 4.5rem)` / 1.05 / weight 480 (Fraunces). H2
  `clamp(2rem, 3.2vw, 2.75rem)` / 1.1 / weight 500 (Fraunces). H3 `1.375rem`
  / 1.25 / weight 600 (Inter). Body `1rem–1.0625rem` / 1.6 / weight 400
  (Inter). Body-large (lede) `1.25rem` / 1.5 (Inter). Caption/meta
  `0.8125rem` / 1.4 / weight 500 / uppercase / `letter-spacing: 0.06em`
  (Inter).
- **Signature motif**: every H2 (and the hero H1, and the closing CTA H2)
  wraps its one emphasized word in `<span className="lp-h2-mark">` +
  `<HandDrawnMark variant="underline" />` — a rust hand-drawn SVG stroke
  positioned via `.lp-h2-mark svg` (absolute, `bottom: -0.35em`). This
  replaces the old gradient-clipped headline word technique.

## 3. Hand-drawn mark system

`components/primitives/HandDrawnMark.tsx` renders one of 4 reusable
bezier-path SVG marks via a `variant` prop: `"underline"` (H2/hero
emphasis), `"circle"` (badges/emphasis, unused so far but available),
`"check"` (checkmark-swash, available), `"swoosh"` (arrow-swoosh, used
flanking the closing CTA). Rust by default, slight rotation baked into each
call site. This is the page's one recurring bespoke-feeling element —
reused across hero, every section H2, and the CTA.

## 4. Section anatomy (current, ground-up rebuild)

- **Navbar** (`Navbar.tsx`): structurally unchanged — still the DS
  `LandingNavbarShell` (mega-menus, mobile drawer, theme toggle all DS-owned
  per its required prop contract). Re-skinned only: cream at rest with a
  hairline `--lp-border` bottom edge, switches to white + soft shadow on
  scroll via a locally-owned `isScrolled` state (the shell has no built-in
  scroll-state prop, so this app toggles it through the `className` prop it
  already supports — `.tapiz-landing-navbar.is-scrolled` in effects.css —
  rather than adding scroll awareness to the DS component). Nav link
  hover/active gets a rust underline (`::after` pseudo-element), never a
  background fill. The theme toggle stays wired (required prop on
  `LandingNavbarShellProps`) but is effectively inert now: since the page is
  light-only, `useLandingDefaultTheme` force-locks `theme` back to `"light"`
  on every render where it drifts, rather than merely defaulting to light
  for first-time visitors as before.
- **Hero** (`Hero.tsx` + new `hero/HeroIllustration.tsx`): asymmetric
  60/40 two-column (stacks on mobile). Left: eyebrow tag, Fraunces H1 with
  one rust hand-underline mark, Inter body-large subhead, two-button CTA
  row (`LandingButton` primary "Get started" + secondary "See how it
  works", same primitive re-skinned onto the new palette, not a new
  component). Right: `HeroIllustration.tsx` — one hand-authored flat
  2-color SVG (ink `#1B1712` line + rust `#C4501C` fill) open
  notebook/gradebook scene: ruled lines, checkbox marks, a small bar chart,
  a circled grade badge, a floating pencil accent. Paths marked
  `data-draw` get a one-time `stroke-dashoffset` draw-on transition, gated
  behind a post-paint `.lp-hero.is-loaded` class set via
  `requestAnimationFrame` in `Hero.tsx` (mount-once, not scroll-driven).
  `components/primitives/GrainOverlay.tsx` renders a `feTurbulence` SVG
  filter at ~3.5% opacity (`.lp-hero-noise`), used only here. The old
  `HeroMockup.tsx` (dashboard-preview mock) is deleted.
- **Trust** (`TrustSection.tsx`, fully repurposed from the old infinite
  marquee): a manual-advance testimonial pull-quote carousel — new
  primitive `components/primitives/QuoteCarousel.tsx` — large Fraunces
  quote, attribution in caption style, small prev/next + dot controls, **no
  autoplay, no marquee motion at all** (deliberately the calmest section on
  the page). Below it, a static row of institution names as plain
  typographic wordmarks (not logo images, not a marquee). Placeholder
  testimonial content (`trust.quotes` in the landing i18n namespace) is
  clearly fictional and will need real customer quotes before this reads as
  a genuine trust signal.
- **Stats band: removed entirely.** The old count-up gradient band
  (`StatsSection.tsx`) and its `hooks/useCountUp.ts` are deleted outright,
  unmounted from `LandingSectionsStack.tsx`, with no replacement — its
  "prove the platform is real" purpose is now covered by the Trust section.
- **Features** (`FeaturesSection.tsx`, internals rebuilt): an editorial
  alternating-row list, rendered inline by the section (the standalone
  `components/primitives/EditorialRow.tsx` primitive it once used has since
  been folded back in and deleted). 5 rows (`01`–`05`), each: a caption-style number,
  a rust-filled circular icon tile (ink-colored lucide glyph inside), a
  Fraunces H3, an Inter body description, and a small flat icon rendered
  large + faint (24% opacity rust) as the row's "media" side — no bento
  grid, no card borders/shadows, rows separated by generous whitespace + a
  hairline `border-top` divider (`.lp-editorial-row + .lp-editorial-row`
  equivalent via `:first-child` exclusion).
- **Ecosystem** (`EcosystemSection.tsx`, visuals rebuilt, `useEcosystemProducts`
  data/link-out logic untouched): hub-and-spoke shape kept structurally
  (one featured hub card + a bordered row-list of spokes). Hub card: white
  surface, `border-top: 3px solid var(--lp-rust)`, LMS glyph. Spoke rows:
  a `.lp-eco-row-icon` tile using `--lp-teal` — **the only place teal
  appears on the whole page** — plus product name, one-line description,
  trailing chevron. The pointer-tilt effect is fully removed:
  `hooks/useTiltOnHover.ts` is deleted and there are no remaining call
  sites (it previously touched both the old bento cards and this section's
  featured card). Motion: spoke rows fade up via native CSS
  `animation-timeline: view()`, staggered with `--row-index` feeding
  `animation-delay: calc(var(--row-index) * 60ms)` set inline per row.
- **Pricing** (`PricingSection.tsx`, visual-only — `usePlanData()` untouched,
  shared live with in-app `UpgradePlanDialog`/`PlanStatusCard`): white cards
  on cream canvas, hairline borders. The Recommended/Pro tier gets a flat
  `2px solid var(--lp-rust)` border + a rust-filled "Recommended" ribbon
  instead of the old animated conic-gradient rotating ring — the
  `@property --lp-price-ring-angle` custom property and its `@keyframes
  lpPriceRingSpin` are deleted entirely, along with the ring's box-shadow
  treatment. No looping animation anywhere in this section now.
- **FAQ** (`FAQSection.tsx`, visual-only): accordion mechanic unchanged
  (sticky intro left, single-open accordion right, CSS-native
  `grid-template-rows` height animation). Only the open item's left-border
  accent changed, from purple to `var(--lp-rust)`.
- **Closing CTA** (`CTASection.tsx`, rebuilt): the old ink-dark band +
  purple/ember glow-pair treatment is deleted entirely. New treatment:
  full-width `--lp-canvas-alt` band, centered content, Fraunces H2 with one
  rust hand-underline mark, Inter body copy, a single large primary CTA
  button, and one low-opacity `HandDrawnMark variant="swoosh"` flanking the
  copy (`.lp-cta-marks`, pointer-transparent). The bullet list and secondary
  CTA from the old version are dropped in favor of one clear action, per
  the simplified spec.
- **Footer** (`Footer.tsx`, visual-only): dense 5-column structural layout
  unchanged, but the decorative course-pattern/schedule/progress SVG
  illustrations (three absolutely-positioned decorative `<div>` blocks) are
  **removed** rather than restyled — they didn't translate cleanly into the
  flat ink+rust line-art language, and the footer now reads as
  text-forward and quiet per the spec. Background is `--lp-canvas-alt`,
  link hover is a rust underline. No teal.

## 5. Buttons

- DS `btn-primary`/`btn-secondary` (rendered by `LandingButton` for its
  `primary`/`secondary` variants) are re-skinned in-place, not
  reimplemented: primary = flat `--lp-rust` fill, hover darkens via
  `color-mix(... black)`; secondary = white surface + `--lp-border-hi`
  border, hover fills `--lp-canvas-alt`. `.lp-btn-ghost` (plain text,
  sliding underline, arrow shift) is unchanged structurally but its
  hover color is now rust instead of the old purple-adjacent ink.
- Small radius (`--lp-radius-sm`), 200ms ease transitions throughout.

## 6. Section order

Hero → Trust (quote carousel + institution wordmarks) → Features
(editorial rows) → Ecosystem (hub & spokes) → Pricing (cards + rust ribbon)
→ FAQ (accordion) → CTA (cream-alt band) → Footer. (No Stats band; it's
deleted, not relocated.)

## 7. Motion

- **Everything is one-shot.** Nothing loops (the old marquee/count-up/tilt
  looping patterns are all removed, not replaced with new loops).
- **Native CSS over JS where practical.** Features rows, Ecosystem spoke
  rows, and the closing CTA use `animation-timeline: view()` +
  `animation-range` wrapped in `@supports (animation-timeline: view())` —
  this is a reasonably new API (Chromium-only as of this writing; Firefox
  and Safari don't support it yet), so every one of those elements has a
  static, fully-visible fallback (no `opacity: 0` outside the
  `@supports` block) rather than depending on JS as the *only* path to
  visibility. **Decision**: `hooks/useRevealOnView.ts` (IntersectionObserver)
  is kept, not deleted, and Pricing/FAQ still use it via the
  `.lp-reveal`/`.lp-reveal-stagger` utility classes — those two sections
  weren't explicitly named for the CSS-native treatment in the approved
  spec, and mixing both mechanisms per-section (rather than migrating every
  section to `view()`) keeps the diff smaller while `view()` support
  matures. Revisit once Baseline coverage improves.
- The hero's entrance (copy fade+rise, illustration `stroke-dashoffset`
  draw-on) is intentionally NOT scroll-driven — it's a one-time,
  post-mount transition gated by a `requestAnimationFrame`-set `.is-loaded`
  class, since the hero is always in view on load.
- `hooks/useCountUp.ts` and `hooks/useTiltOnHover.ts` are deleted outright,
  along with every call site.
- Every animation is wrapped so `@media (prefers-reduced-motion: reduce)`
  disables it to an instant final state — verified per rule added in this
  rewrite (the global reduced-motion block at the bottom of
  `effects.css` plus per-component `@supports`/`@media` guards for the
  `view()`-timeline rules, which don't inherit the global block's
  `animation-duration: 0.001ms` override cleanly for `animation-timeline`,
  so they're additionally set to `animation: none !important`).

## 8. Auth / legal pages reuse

`LegalPageScaffold.tsx` (privacy policy, terms of service) still consumes
the same DS `LandingNavbarShell` as the homepage `Navbar.tsx`. Its inner
content cards no longer reference DS tokens (`text-txt-1`, `border-border`,
`bg-tint-lavender`, `text-primary-300`) — those resolve through the app's
authenticated-theme context (light/dark, 8 skins) and would drift out of
sync with this page's now-locked, light-only editorial palette. They're
rewritten to read `--lp-text`/`--lp-border`/`--lp-surface`/`--lp-rust`
directly via inline `style`, matching how the rest of the landing page is
styled. `.lp-container` and the `Brand` primitive are still shared
directly. Auth pages (`login-form.css`) keep their own independent
`--lp-*` override block (unrelated to this rewrite) — not touched here.
