# tapiz-lms/apps/web Rules

React + TypeScript UI with feature-based architecture.

## Structure

- `src/pages`: page composition/container layer.
- `src/features/<feature>/components`: feature UI.
- `src/features/<feature>/hooks`: feature orchestration/query/mutation logic.
- `src/features/<feature>/services`: API calls — **do not add; use SDK instead**.
- `src/features/<feature>/models` or `*.types.ts`: types and public shapes.
- `src/shared`: shared UI, hooks, types, and layout patterns.
- `src/lib/tapizSdk.ts`: single SDK instance (`tapiz` export).

## API Calls — SDK First

All API calls go through `@tapizlabs/sdk`. Do not write raw `axios`/`fetch`, except for the narrowly documented unload-keepalive path: a `beforeunload`/`pagehide` `fetch(..., { keepalive: true })` may be used for a final best-effort `PATCH`/`DELETE` when the browser is leaving the page and the normal async SDK request cannot be awaited reliably. Keep those calls isolated, authenticated with `unloadAuthHeaders()`, and never use this exception for normal foreground API traffic.

```ts
// Correct: import service from SDK subpath
import { authService } from "@tapizlabs/sdk/auth";
import { attendanceService } from "@tapizlabs/sdk/attendance";

// Use in hooks with React Query
queryFn: () => authService.login(payload).then(r => r.data)
```

Available subpaths include `auth`, `attendance`, `admin`, `analytics`, `audit`, `billing`, `decks`, `documents`, `drafts`, `exams`, `faculty-manager`, `flashcards`, `forms`, `grades`, `knowledge`, `license`, `mailbox`, `materials`, `news`, `notifications`, `oauth`, `office-hours`, `plan`, `posts`, `reports`, `score-sheets`, `settings`, `storage`, `storage-settings`, `students`, `subjects`, `system`, `todos`, `activity-log`, and `api-keys`. `storage` is admin-plane only (Tapiz Storage v2, standalone service) — see the workspace root `CLAUDE.md`. `api-keys` is admin CRUD only; external systems call the `/integrations/*` API directly.

Contracts/shared types: `import type { ... } from "@tapizlabs/sdk/contracts"`.

## Design System — `@tapizlabs/ui`

Import all UI primitives from `@tapizlabs/ui`. Do not reimplement existing components.

- Form/mutation errors → `<FormError message={...} />` (not `<p className="text-warn">`)
- Info/warning banners → `<InfoBanner>`
- Modals → `<BaseModal>` or `<ConfirmDialog>`
- Buttons, inputs, badges, tables, etc. → from `@tapizlabs/ui`
- Editorial layer (since 3.2.0): the shell is `tapiz-app-frame` + `tapiz-app-sheet`; heroes use `tapiz-editorial-panel`, cards on them `tapiz-glass`, display headings `font-editorial`. Decorative edge glyphs use `tapiz-glyph` / `tapiz-glyph-soft` (theme-aware color and opacity), never a hardcoded `opacity-[0.0x]`.
- Theming: `contexts/ThemeContext.tsx` applies light/dark/auto; there are no color skins (removed 2026-10-16). Display and accessibility prefs (font size, reduced motion, underlined links, high contrast `a11y-high-contrast`, density `data-density="compact"`) live in `shared/hooks/useAccessibility.ts`; their CSS is in `src/index.css`. Tables with fixed geometry opt out of compact density with `data-density-fixed`. Per-user personalization (home page sections/shortcuts, pinned menu pages) is `features/personalization`: stored on the account (`GET`/`PATCH /personalization`, table `user_personalization`) with a local copy in localStorage for a flicker-free reload.

### Mandatory authenticated-page composition

- Every non-dashboard route uses the shared `PageHeader` composition. Until the matching DS release is consumed, use `shared/components/ui/ThemedPageHeader` only as the compatibility wrapper. Do not build another page-header variant.
- PageHeader left column: ink icon tile aligned with the title, title, subtitle/description, then an optional primary action below the text. Right column: one `InfoBanner` or `SubjectPicker`, vertically centered.
- When a subject picker is required and the subtitle already explains the page, omit a redundant short InfoBanner.
- PageHeader create/add/export actions use `Button variant="primary"`, 36–40px height, and the regular button radius. Do not use pill-shaped buttons.
- Main cards use DS `Surface radius="xl"`, soft semantic borders (`border-border/50` to `/65`), semantic surfaces, and restrained elevation. Nested groups use `Surface radius="lg"` or canonical DS controls. Do not introduce sharp cards, heavy full-strength borders, or local radius overrides.
- Large empty states use the mail-style pattern: broad rounded surface, thematic edge graphics, centered icon tile, title, short explanation, and one primary action. Use a separated side rail for optional providers/steps on wide screens.
- Until the matching DS release is consumed by the running app, use `shared/components/ui/ThemedSplitEmptyState` as the single compatibility wrapper for broad split empty states. Do not recreate this layout inside pages.
- PageHeader, EmptyState, and SidePanel graphics must reuse their semantic icon, use the `tapiz-glyph` / `tapiz-glyph-soft` tokens for color and opacity, and never capture pointer events.
- Dialogs must use DS `BaseModal` or `ConfirmDialog`. Do not create page-local backdrops or modal surface geometry. The canonical composition is a centered semantic icon tile, title/subtitle header, scrollable body, restrained thematic edge graphics, and a footer using DS `Button` sizes. Destructive confirmations use `ConfirmDialog danger`; regular confirmations use its primary hierarchy.
- **Dialog actions go in `BaseModal`'s `footer` prop** (local workspace `packages/ui`), never at the end of `children` — content there scrolls away, so in a tall dialog the confirm button is unreachable until the user scrolls to the bottom. A submit button in the footer sits outside the body's `<form>`, so keep a hidden `type="submit"` inside the form if Enter-to-submit matters.
- Dialog behavior is also centralized: focus trap, initial/restore focus, Escape handling, backdrop dismissal, body scroll lock, `dialog`/`alertdialog` semantics, and responsive action order must not be reimplemented at call sites.
- Body/explanatory copy defaults to 14px. Supporting metadata stays at 12–13px and must not carry the main message.
- Apply the same patterns for student, assistant, faculty manager, and admin roles.
- Do not use long em dashes in user-facing copy.
- Never override DS component geometry from a page. Do not add `rounded-*`, fixed `h-*`, internal `px/py-*`, or border-strength classes to `Button`, `SegmentedTabs`, `ActionMenu`, `Input`, `EmptyState`, `PageHeader`, or `SidePanel`. Use their `size`, `variant`, `density`, and `padding` props. If the primitives do not align, fix `packages/ui` (`@tapizlabs/ui`) instead of adding a local exception.

## Rules

- Pages should not import feature internals when feature `index.ts` exists.
- Presentational components receive props and avoid services/router/React Query.
- Hooks/container components can use query, mutation, router, and toast.
- One React component per file, except thematic icon sets.
- Complex props/payload shapes go to `*.types.ts` or models, not inline.
- Use Tailwind classes by default. Inline style only for dynamic values, CSS variables, canvas/chart dimensions, or runtime animation offsets.
- **Use canonical Tailwind classes, never arbitrary-value equivalents** (the `tailwindcss-intellisense` `suggestCanonicalClasses` warnings must stay at zero). Write `text-txt-4` not `text-[var(--color-txt-4)]`, `border-border` not `border-[var(--color-border)]`, `rounded-xs` not `rounded-[2px]`, `py-0.5` not `py-[2px]`. For colour/spacing/radius that maps to a design-system token or default scale step, use the named utility. Reserve `[...]` arbitrary values only for genuinely one-off values with no token/scale equivalent. The same applies to inline `style={{ color: "var(--color-...)" }}` — prefer the Tailwind token class.
- **Never size text in `px`** — not `text-[13px]`, not `style={{ fontSize: "13px" }}`, not `font-size: 13px` in a `.css` file. The accessibility font-scale setting (Settings → Accessibility) works by changing the root `font-size`, so a `px` literal is frozen and simply ignores it. Use the scale, which extends Tailwind's defaults with four steps defined in `src/index.css`'s `@theme` block: `text-3xs` (10px), `text-2xs` (11px), `text-xs-plus` (13px), `text-sm-plus` (15px), alongside the stock `text-xs` (12), `text-sm` (14), `text-base` (16), and up. For a genuinely one-off size with no step, use a rem arbitrary value (`text-[1.375rem]`), never px. Sizes are stated at the default 16px root.
- Keep existing i18n namespaces and UI language. Avoid hardcoded text where namespace exists.
- **Namespaces are lazy-loaded, so the page must load every namespace its subtree translates against.** `useNamespace(ns)` fetches the bundle; a bare `useTranslation(ns)` does not. A component using a namespace the page never loaded renders raw keys (`published.emptyTitle`) even though the translations exist in all five locales — so raw keys on screen mean a missing `useNamespace`, not a missing translation. When a page renders a component from another feature, pass an array: `useNamespace(["knowledge", "flashcards"])`.
- If adding barrel exports, update consumers to canonical imports immediately.
- Avoid cyclic imports; fix dependency direction or move shared types/helpers to neutral files.

## Versioning & Changelog

App version follows the ecosystem `M.DDMMYY[.N]-w` scheme documented in the workspace root `CLAUDE.md` (e.g. `1.160726-w` = major 1, 16 July 2026, web build) — **not semver**. Source of truth: `apps/web/package.json`'s `version` field; keep `public/changelog.json`'s latest entry's `version` in sync with it whenever bumping.

When shipping a release worth surfacing to users:
- Bump `package.json` `version` to the new `vM.DDMMYY`.
- Add a new entry at the **top** (newest-first) of `public/changelog.json` with `version`, `date` (ISO), `tag`, and `changes[]` (each `{ type: "new"|"improved"|"fix", key }`, `key` is an i18n key resolved in the `changelog` namespace).
- Add matching `key` → text entries in `src/i18n/locales/*/changelog.json` for all 5 locales (`en`, `sr`, `sr-Cyrl`, `fr`, `hu`). Keep the `v` prefix in key names lowercase-latin regardless of locale/script (it's a technical id, not translated text).
- Optionally add a `highlights` array (image/SVG path + `titleKey`/`descriptionKey`) to feature the release in the one-time "What's New" carousel (`features/whats-new/`, mounted in `UILayout.tsx`) shown once per browser after login — see `pages/public/changelog/schema.ts`/`types.ts` for the shape. Releases without `highlights` fall back to a plain change-list in that modal.
- Run `npm run audit:locales` after editing locale files.

## Checks

```bash
npm run lint
npm run typecheck
npm run audit:cycles
npm run audit:locales
```
