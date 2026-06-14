# Tapiz Landing — Design Rules

Visual language for the public landing (and reused on auth pages). Everything is
built on `@tapizlabs/ui` design tokens and lives in
[`styles/effects.css`](./styles/effects.css), scoped under `.lp-page`.

> Dark is the default palette; light is layered via `html:not(.dark) .lp-page`.
> Never hardcode colors (`gray-*`, `bg-white`, hex) — always use tokens.

## 1. Tokens (foundation)

| Purpose | Tokens |
|---|---|
| Surfaces | `--color-ink-000` (page), `--color-ink-100/200/300` (surface → float) |
| Text | `--color-txt-1` (primary), `txt-2`, `txt-3` (muted), `txt-4` (soft) |
| Accent | `--color-primary-300/400` (cyan/teal) — primary |
| Signal | `--color-signal-400` (lime) — **sparingly**, accent only |
| Status | `--color-good`, `--color-warn` |
| Borders | `--color-border`, `--color-border-hi` |
| Fonts | `--font-display` / `--font-body` (IBM Plex Sans), `--font-mono` (IBM Plex Mono) |

Local landing layer (defined on `.lp-page`): `--lp-accent`, `--lp-signal`,
`--lp-accent-grad`, `--lp-surface*`, `--lp-shadow*`, etc.

## 2. Scale & rhythm

- `--lp-max: 1200px` · `--lp-pad: clamp(1.1rem, 4vw, 2rem)` · `--lp-gap: clamp(1rem, 2vw, 1.5rem)`
- Section vertical rhythm: `--lp-section-y: clamp(2.75rem, 5.5vw, 4.75rem)` (compact, not sprawling)
- Container: `width: min(100% - 2*pad, max); margin-inline: auto`

## 3. Radii (modern & rounded — not sharp/brutalist)

- Cards `--lp-radius: 20px` · small `12px` · large blocks (CTA) `28px` · pills `999px`

## 4. Typography

| Element | Size / weight |
|---|---|
| Hero h1 | `clamp(2.7rem, 6.4vw, 4.9rem)`, 800, `line-height .98`, `-.045em`, `text-wrap: balance` |
| Section h2 | `clamp(2.1rem, 4.6vw, 3.6rem)`, 800, `-.035em` |
| Card title | ~1.1–1.22rem, 700–750, `-.02/-.03em` |
| Body | `--lp-muted`, `line-height 1.6`, `clamp(1rem, 1.3vw, 1.12rem)` |
| Eyebrow / kicker | `--font-mono`, `.72rem`, UPPERCASE, `letter-spacing .14em`, accent, leading dash (hidden when centered) |

## 5. Color & background

- **Accent = cyan** (`primary`). Gradient for highlights: `linear-gradient(135deg, primary-400, primary-300)` (gradient text, icon chips, badges).
- **Signal (lime) used sparingly** — a signal feature card, the button hover edge.
- **Page background:** radial mesh (accent top-left + signal top-right) over `--color-ink-000`, plus a faint dotted grid (`radial-gradient` dots, masked toward the top).

## 6. Surfaces / cards

- `1px solid var(--lp-border)` + `border-radius: 20px` + translucent surface + `backdrop-filter: blur(8px)`
- **Hover:** `translateY(-4px)` + `border-color: border-hi` + soft shadow
- **Icon chip:** 2.8rem, radius 12px, `accent-soft` bg + `inset 0 0 0 1px accent-line` (no hard border)

## 7. Buttons (brand signature)

- **Primary & secondary are flat at rest** (`box-shadow: none`), radius 12px, display font.
- **Hover:** signal edge on the **bottom + right only** → `box-shadow: 4px 4px 0 var(--color-signal-400)`.
- Do **not** use an even ring on all sides (`0 0 0 2px`), glow halos, or a `translateY` lift on these buttons.
- This is the cross-product standard (see root `CLAUDE.md`).

## 8. Motion

- Transitions `.16–.2s ease`; hover lift on cards.
- **FadeIn on scroll** (IntersectionObserver, `translateY(28px) → 0`, opacity).
- Hero "product window" floats (`lpFloat`); live dot pulses.
- **Always** include `@media (prefers-reduced-motion: reduce)` that disables animation.

## 9. Section layout

- **Section header:** eyebrow → h2 → p; variants `is-left` / `is-center`.
- Grids: capabilities 3-col, operations 2-col, workflow 3-col, modules 2-col, pricing 3-col.
- Lean narrative (~9 blocks): **Hero → Operations → Capabilities → Workflow → Modules → Comparison → Pricing → FAQ → CTA → Footer**.

## 10. Responsive

| Breakpoint | Change |
|---|---|
| `1024px` | 2-col grids collapse; hero stacks vertically |
| `860px` | desktop nav hidden; mobile menu shows (+ language inside drawer) |
| `680px` | everything single-column; comparison table → stacked cards |
| `420px` | hero KPIs 2-col; CTA buttons full-width |

## 11. Footer (tapiz-boards style)

- Gradient background + radial accent glow.
- Column headings mono UPPERCASE (weight 950, `letter-spacing .18em`).
- Links: accent icon (no chip/border), hover `translateX(3px)`; bottom bar mono UPPERCASE.

## 12. Auth pages reuse

Same language via `.auth-*` classes in [`../../css/login-form.css`](../../css/login-form.css):
`.auth-page` (mesh background), `.auth-aside` (panel with orbs), `.auth-accent`
(gradient text), `.auth-card`, `.auth-chip`, rounded inputs with an accent focus
ring, and the same buttons with the signal hover edge.
