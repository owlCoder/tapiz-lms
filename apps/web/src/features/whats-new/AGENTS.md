# What's New — rules

The one-time post-login carousel (`WhatsNewModal`, mounted in `UILayout.tsx`). Driven by the
`highlights` array of the newest entry in `public/changelog.json`.

## Binding rule: one dedicated SVG illustration per slide

**Every What's New slide must have its own illustration, and that illustration must be a
hand-built inline SVG component.** No exceptions:

- **One slide, one component.** Never reuse an existing illustration for a new slide, and never
  point two `highlights` entries at the same `image` key. Each slide depicts *its own* feature.
- **SVG only.** Inline `<svg>` in a `.tsx` component under `components/illustrations/`. Never a
  raster image (PNG/JPG), never a screenshot, never an icon standing in for a real illustration.
- Register the component in `illustrationMap.tsx` under a camelCase key, and reference that key
  as `image` in the changelog entry. An unregistered key silently renders nothing.

Applies to the What's New carousel only — not to deck/slide templates in `features/slides`,
which are a separate system with their own rules.

## Illustration conventions

Follow the existing components (`DecksIllustration.tsx` is the reference):

- `width="640" height="360" viewBox="0 0 640 360"`, `className="w-full rounded-lg border border-border"`.
- **Token colours only** — `var(--tapiz-bg-surface)`, `var(--tapiz-bg-surface-muted)`,
  `var(--tapiz-bg-surface-raised)`, `var(--color-primary-300)`, `var(--color-signal-400)`,
  `var(--color-border)`, `var(--color-border-hi)`. Never a hardcoded hex: these render on both
  light and dark themes and under all 8 skins.
- Abstract the UI (bars, cards, swatches) rather than lettering it — the illustration is not
  localized, so it must carry meaning without text.
- Use `var(--color-primary-300)` for the element the release is about, so the eye lands on the
  new thing; keep supporting furniture in border tokens.

## Adding a release

Version bump + `changes[]` + per-locale copy are covered in `apps/web/CLAUDE.md`
("Versioning & Changelog"). Beyond that, for each highlight:

1. Write the illustration component, register it in `illustrationMap.tsx`.
2. Add the `highlights` entry (`image`, `titleKey`, `descriptionKey`).
3. Add `titleKey`/`descriptionKey` text to **all 5** locales (`en`, `sr`, `sr-Cyrl`, `fr`, `hu`),
   then run `npm run audit:locales`.

Copy is marketing copy for end users: say what they can now do, never how it was implemented or
what was broken before.
