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

All API calls go through `@tapizlabs/sdk`. Do not write raw `axios`/`fetch`.

```ts
// Correct: import service from SDK subpath
import { authService } from "@tapizlabs/sdk/auth";
import { attendanceService } from "@tapizlabs/sdk/attendance";

// Use in hooks with React Query
queryFn: () => authService.login(payload).then(r => r.data)
```

Available subpaths: `auth`, `attendance`, `admin`, `analytics`, `audit`, `billing`, `documents`, `drafts`, `faculty-manager`, `forms`, `grades`, `knowledge`, `license`, `mailbox`, `materials`, `news`, `notifications`, `oauth`, `office-hours`, `plan`, `posts`, `reports`, `score-sheets`, `settings`, `students`, `subjects`, `system`, `todos`, `activity-log`.

Contracts/shared types: `import type { ... } from "@tapizlabs/sdk/contracts"`.

## Design System — `@tapizlabs/ui`

Import all UI primitives from `@tapizlabs/ui`. Do not reimplement existing components.

- Form/mutation errors → `<FormError message={...} />` (not `<p className="text-warn">`)
- Info/warning banners → `<InfoBanner>`
- Modals → `<BaseModal>` or `<ConfirmDialog>`
- Buttons, inputs, badges, tables, etc. → from `@tapizlabs/ui`

## Rules

- Pages should not import feature internals when feature `index.ts` exists.
- Presentational components receive props and avoid services/router/React Query.
- Hooks/container components can use query, mutation, router, and toast.
- One React component per file, except thematic icon sets.
- Complex props/payload shapes go to `*.types.ts` or models, not inline.
- Use Tailwind classes by default. Inline style only for dynamic values, CSS variables, canvas/chart dimensions, or runtime animation offsets.
- **Use canonical Tailwind classes, never arbitrary-value equivalents** (the `tailwindcss-intellisense` `suggestCanonicalClasses` warnings must stay at zero). Write `text-txt-4` not `text-[var(--color-txt-4)]`, `border-border` not `border-[var(--color-border)]`, `rounded-xs` not `rounded-[2px]`, `py-0.5` not `py-[2px]`. For colour/spacing/radius that maps to a design-system token or default scale step, use the named utility. Reserve `[...]` arbitrary values only for genuinely one-off values with no token/scale equivalent. The same applies to inline `style={{ color: "var(--color-...)" }}` — prefer the Tailwind token class.
- Keep existing i18n namespaces and UI language. Avoid hardcoded text where namespace exists.
- If adding barrel exports, update consumers to canonical imports immediately.
- Avoid cyclic imports; fix dependency direction or move shared types/helpers to neutral files.

## Checks

```bash
npm run lint
npm run typecheck
npm run audit:cycles
npm run audit:locales
```
