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

All API calls go through `@stative/sdk`. Do not write raw `axios`/`fetch`, except for the narrowly documented unload-keepalive path: a `beforeunload`/`pagehide` `fetch(..., { keepalive: true })` may be used for a final best-effort `PATCH`/`DELETE` when the browser is leaving the page and the normal async SDK request cannot be awaited reliably. Keep those calls isolated, authenticated with `unloadAuthHeaders()`, and never use this exception for normal foreground API traffic.

```ts
// Correct: import service from SDK subpath
import { authService } from "@stative/sdk/auth";
import { attendanceService } from "@stative/sdk/attendance";

// Use in hooks with React Query
queryFn: () => authService.login(payload).then(r => r.data)
```

Available subpaths include `auth`, `attendance`, `admin`, `analytics`, `audit`, `decks`, `documents`, `drafts`, `exams`, `faculty-manager`, `flashcards`, `forms`, `grades`, `knowledge`, `materials`, `news`, `notifications`, `oauth`, `office-hours`, `posts`, `reports`, `score-sheets`, `settings`, `storage`, `students`, `subjects`, `system`, `todos`, `activity-log`, and `api-keys`. `storage` is the super_admin file storage panel only (`apps/api` `/storage-admin`). `api-keys` is admin CRUD only; external systems call the `/integrations/*` API directly.

Contracts/shared types: `import type { ... } from "@stative/sdk/contracts"`.

## Design System — `@stative/ui`

Import all UI primitives from `@stative/ui`. Do not reimplement existing components.

- Form/mutation errors → `<FormError message={...} />` (not `<p className="text-warn">`)
- Info/warning banners → `<InfoBanner>`
- Modals → `<BaseModal>` or `<ConfirmDialog>`
- Buttons, inputs, badges, tables, etc. → from `@stative/ui`
- Editorial layer (since 3.2.0): the shell is `tapiz-app-frame` + `tapiz-app-sheet`; heroes use `tapiz-editorial-panel`, cards on them `tapiz-glass`, display headings `font-editorial`. Decorative edge glyphs use `tapiz-glyph` / `tapiz-glyph-soft` (theme-aware color and opacity), never a hardcoded `opacity-[0.0x]`.
- Theming: `contexts/ThemeContext.tsx` applies light/dark/auto. The reader may also pick the accent color (`shared/hooks/useAccent.ts`, `data-accent` on `<html>`; see the design guide). Accent-colored text and borders use `--tapiz-accent-text`, never `--tapiz-accent`. Display and accessibility prefs (font size, reduced motion, underlined links, high contrast `a11y-high-contrast`, density `data-density="compact"`) live in `shared/hooks/useAccessibility.ts`; their CSS is in `src/index.css`. Tables with fixed geometry opt out of compact density with `data-density-fixed`. Per-user personalization (pinned menu pages) is `features/personalization`: stored on the account (`GET`/`PATCH /personalization`, table `user_personalization`) with a local copy in localStorage for a flicker-free reload.

### Design guide

**Read [docs/design-guide.md](../../docs/design-guide.md) before adding or changing any screen.** It
sets the tokens, the components and how text is written. Flat cards with a 1px line and one soft
shadow; lists instead of card grids; no offset shadows, no hero headers, no slogans. A new page also gets
its help steps (`features/help/models/pageHelp.ts`).

A page starts with `ScreenTitle`; lists are `Panel`s of rows (see "Lists of records" in the guide).

- Empty states use DS `EmptyState`, never a bare sentence: an icon naming what is missing, a short title, one line of explanation and at most one action, inside the block they belong to (`size="compact" surface={false}` in a panel, `size="inline"` for a single empty day or row).
- Do not use long em dashes in user-facing copy.
- Dialogs must use DS `BaseModal` or `ConfirmDialog`. Do not create page-local backdrops or modal surface geometry. The canonical composition is a centered semantic icon tile, title/subtitle header, scrollable body, no decorative graphics, and a footer using DS `Button` sizes. Destructive confirmations use `ConfirmDialog danger`; regular confirmations use its primary hierarchy.
- **Dialog actions go in `BaseModal`'s `footer` prop** (local workspace `packages/ui`), never at the end of `children` — content there scrolls away, so in a tall dialog the confirm button is unreachable until the user scrolls to the bottom. A submit button in the footer sits outside the body's `<form>`, so keep a hidden `type="submit"` inside the form if Enter-to-submit matters.
- Dialog behavior is also centralized: focus trap, initial/restore focus, Escape handling, backdrop dismissal, body scroll lock, `dialog`/`alertdialog` semantics, and responsive action order must not be reimplemented at call sites.
- Body/explanatory copy defaults to 14px. Supporting metadata stays at 12–13px and must not carry the main message.
- Apply the same patterns for student, assistant, faculty manager, and admin roles.
- Never override DS component geometry from a page. Do not add `rounded-*`, fixed `h-*`, internal `px/py-*`, or border-strength classes to `Button`, `SegmentedTabs`, `ActionMenu`, `Input`, `EmptyState`, `PageHeader`, or `SidePanel`. Use their `size`, `variant`, `density`, and `padding` props. If the primitives do not align, fix `packages/ui` (`@stative/ui`) instead of adding a local exception.

## Rules

- A subject is one database row per academic year. Screens show one entry per course (code and study programme) with its years, newest first: use `shared/models/courses.ts`, and never list the years as separate subjects.
- Pages should not import feature internals when feature `index.ts` exists.
- Presentational components receive props and avoid services/router/React Query.
- Hooks/container components can use query, mutation, router, and toast.
- One React component per file, except thematic icon sets.
- Complex props/payload shapes go to `*.types.ts` or models, not inline.
- Use Tailwind classes by default. Inline style only for dynamic values, CSS variables, canvas/chart dimensions, or runtime animation offsets.
- **Use canonical Tailwind classes, never arbitrary-value equivalents** (the `tailwindcss-intellisense` `suggestCanonicalClasses` warnings must stay at zero). Write `text-txt-4` not `text-[var(--color-txt-4)]`, `border-border` not `border-[var(--color-border)]`, `rounded-xs` not `rounded-[2px]`, `py-0.5` not `py-[2px]`. For colour/spacing/radius that maps to a design-system token or default scale step, use the named utility. Reserve `[...]` arbitrary values only for genuinely one-off values with no token/scale equivalent. The same applies to inline `style={{ color: "var(--color-...)" }}` — prefer the Tailwind token class.
- **Never size text in `px`** — not `text-[13px]`, not `style={{ fontSize: "13px" }}`, not `font-size: 13px` in a `.css` file. The accessibility font-scale setting (Settings → Accessibility) works by changing the root `font-size`, so a `px` literal is frozen and simply ignores it. Use the scale, which extends Tailwind's defaults with four steps defined in `src/index.css`'s `@theme` block: `text-3xs` (10px), `text-2xs` (11px), `text-xs-plus` (13px), `text-sm-plus` (15px), alongside the stock `text-xs` (12), `text-sm` (14), `text-base` (16), and up. For a genuinely one-off size with no step, use a rem arbitrary value (`text-[1.375rem]`), never px. Sizes are stated at the default 16px root.
- Keep existing i18n namespaces and UI language. Avoid hardcoded text where namespace exists.
- **Namespaces are lazy-loaded through the i18next backend and React Suspense.** `useNamespace(ns)` and `useTranslation(ns)` both request missing bundles before rendering. Bootstrap loads only `common` and `misc` (shared/offline/error copy); route preloading requests each page's declared namespaces. Declare the namespaces used by a subtree, e.g. `useNamespace(["knowledge", "flashcards"])`, and keep translated consumers under a Suspense boundary.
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
