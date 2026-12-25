# Tapiz Landing — Design Rules

Visual language for the public pages (landing, status, and by shared tokens
also legal, changelog, integration, product tour and auth). Tokens and
section styles live in [`styles/effects.css`](./styles/effects.css), scoped
under `.lp-page`.

The landing page itself is retired (`/` redirects to `/login`). The notes below
about the hero and the landing sections are kept as the visual reference; only
the navbar, footer and shared styles are still in the code.

> **"Editorial frame" (2026-10).** Modeled on a framed-sheet SaaS reference
> the product owner picked: the page sits on a white rounded sheet over a
> gray frame, the hero is an inset gray-gradient panel with a giant serif
> wordmark, large surfaces are neutral and the accent comes from the brand palette. Replaces the earlier
> "Ocean" blue and "Editorial Warmth" cream systems. Light and dark are both
> supported. The app has a single brand palette (blue accent, teal signal); the
> former color skins were removed on 2026-10-16.

## 1. Palette (fully theme-aware)

Every `--lp-*` color resolves through the design-system semantic tokens, so
the public pages follow light/dark and the brand palette. Nothing in the palette is a hardcoded hex. Tokens are
declared on `.lp-page` and mirrored on `html:has(main.lp-page)` for portaled
components; dark mode only swaps ramp steps.

| Token | Resolves to | Use |
|---|---|---|
| `--lp-frame` | ink-500/ink-100 mix (light), `ink-000` (dark) | Area around the sheet on framed pages |
| `--lp-canvas` | `--tapiz-bg-surface` (light), `ink-200` (dark) | The sheet, section backgrounds |
| `--lp-canvas-alt` | `--tapiz-bg-surface-muted` / `ink-300` | Soft card surfaces |
| `--lp-surface` | `--tapiz-bg-surface` / `--tapiz-bg-surface-raised` | Raised cards, chips, pills |
| `--lp-text`, `--lp-muted`, `--lp-muted-2` | `--tapiz-text-primary/secondary/muted` | Text ramp; `--lp-text` also fills primary buttons |
| `--lp-border`, `--lp-border-hi` | `--tapiz-border-subtle/strong` | Hairlines |
| `--lp-rust`, `--lp-vivid` | `--tapiz-accent` | Accent text and small accent fills |
| `--lp-on-vivid` | `--tapiz-accent-contrast` | Text/icons on accent fills (dark text in dark mode) |
| `--lp-teal` | `--tapiz-signal` | Secondary (historical name) |
| `--lp-panel-gradient` | ink ramp of the palette | Hero, trust, eco hub, status heading, footer CTA, auth panel |
| `--lp-stage` | txt-1 (light) / ink-500 (dark) gradient + faint accent glow | Hero card behind the phone |
| `--lp-glass`, `--lp-glass-border` | translucent ink-200 / ink-300 | Frosted cards |

Rules: large surfaces are always neutral (the palette's ink ramp); the
accent only appears on small elements. `/status` uses `--tapiz-success`,
`--tapiz-warning` and `--tapiz-danger`, never the accent. The product tour
demo frame (`.tapiz-app-scope`) no longer re-declares a fixed palette: the
real app components inside it read the same tokens from `<html>`.

## 2. Frame

`<main className="lp-page lp-framed"><div className="lp-sheet">…</div></main>`
on the landing and status pages. The sheet uses `overflow: clip` (not
`hidden`) so the DS `LandingNavbarShell` stays sticky inside it. The navbar
has no bottom rule at rest inside a framed page.

## 3. Typography

- Display: `--lp-font-display` (system serif stack), weight 400, tight
  negative tracking. Hero wordmark scales with its column via
  `clamp(3.5rem, 21cqi, 9.5rem)` (the copy column is a size container), so
  long words in other locales still fit on one line.
- Body: Inter Variable. Hero lede is weight 300 at ~1.35rem.
- Eyebrow (`.lp-eyebrow`): ink, uppercase 0.75rem, with a leading hairline
  ("— KICKER"). No colored eyebrows.

## 4. Components

- Buttons: every marketing button is a pill. Primary = ink fill
  (inverts in dark), secondary = transparent with an ink border (the navbar
  CTA). Text links are underlined with a rotated arrow (`↗`).
- Cards: 24px radius, `--lp-canvas-alt` fill, no border or shadow at rest;
  hover lifts to `--lp-surface` with a soft shadow. Icon tiles are ink.
- Floating cards: white pill chips with a colored check, and glass cards
  (`--lp-glass`, `backdrop-filter`), always decorative (`aria-hidden`).
- No decorative doodles: the thematic background glyphs and hand-drawn marks
  were removed from the landing sections. (`ThematicBgGlyphs` remains only
  for the auth side panel and legal pages; `HandDrawnMark` was deleted.)

## 5. Hero (`components/hero/`)

`Hero.tsx` (copy: proof link to `#ecosystem`, wordmark with `+`, lede, a
web/Android meta row, ink CTA to `/integration`, Play Store text link),
`HeroVisual.tsx` (neutral stage card, chips, glass stat and score cards, play button
to `/product-tour`), `HeroPhone.tsx` (a drawn, translated phone screen, not a
screenshot), `LogoStrip.tsx` (grayscale ecosystem wordmarks below the panel).
Copy keys: `landing.hero.*` and `landing.hero.visual.*`; `hero.description`
stays for SEO only.

## 6. Section order

Hero → logo strip → Trust (gradient quote card) → Features (pill tabs + soft
card) → Suite (Forms/Docs/Decks cards) → Ecosystem (gradient hub card +
soft list) → FAQ → Footer.

Footer (`components/footer/`, styles in [`styles/footer.css`](./styles/footer.css)):
`FooterCta` (theme-aware gray-gradient band, same surface as the hero, with
the closing CTA, ink solid + ghost pills, and a glass grid linking every
ecosystem product), then a `--lp-canvas-alt` sheet
with `FooterColumns` (brand column with contact pill and Play Store link,
then Product / Ecosystem / Access / System columns), the legal row with a
status pill, and a giant serif "Tapiz" wordmark fading out over the bottom
edge. Section anchors are prefixed with `/` off the landing page so they
work from `/integration` and `/product-tour` too.

## 7. Motion

- Hero entrance is one-shot, gated by `.is-loaded` set in a
  `requestAnimationFrame` after mount; chips and the stat card then idle-float
  gently, the play button has a soft pulse ring.
- Other sections keep their existing mechanisms (`useRevealOnView`,
  `animation-timeline: view()` with static fallbacks).
- Everything is disabled under `prefers-reduced-motion: reduce`.

## 8. Radius overrides

The `@layer theme` "radius restore" block in `effects.css` still forces
landing radii with `!important` (a leftover from the 1.x flat reset that DS
3.x no longer ships). Keep it in sync when changing a radius, or delete it
once nothing depends on it.

## 9. Auth side panel

`features/auth/components/aside/` (`AuthAsideShell`, `AuthFlowScene`, styles
in `authAside.css`) uses the same language: the panel is an inset
`--lp-panel-gradient` card with rounded corners next to the form, a dash
eyebrow, a large thin serif headline (emphasis in italic, no hand-drawn
marks), a hairline above the lede, and white cards / step rows whose active
state uses `--lp-vivid` from the palette.
