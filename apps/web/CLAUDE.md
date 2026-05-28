# tapiz-reactjs-ui Rules

React + TypeScript UI with feature-based architecture.

## Structure

- `src/pages`: page composition/container layer.
- `src/features/<feature>/components`: feature UI.
- `src/features/<feature>/hooks`: feature orchestration/query/mutation logic.
- `src/features/<feature>/services`: API calls.
- `src/features/<feature>/models` or `*.types.ts`: types and public shapes.
- `src/shared`: shared UI, hooks, types, and layout patterns.

## Rules

- Pages should not import feature internals when feature `index.ts` exists.
- Presentational components receive props and avoid services/router/React Query.
- Hooks/container components can use query, mutation, router, and toast.
- One React component per file, except thematic icon sets.
- Complex props/payload shapes go to `*.types.ts` or models, not inline.
- Use existing shared inputs/buttons/error/loading/empty components before adding new ones.
- Use Tailwind classes by default. Inline style only for dynamic values, CSS variables, canvas/chart dimensions, or runtime animation offsets.
- Keep existing i18n namespaces and UI language. Avoid hardcoded text where namespace exists.
- If adding barrel exports, update consumers to canonical imports immediately.
- Avoid cyclic imports; fix dependency direction or move shared types/helpers to neutral files.

Checks:

```bash
npm run lint
npm run typecheck
npm run audit:cycles
npm run audit:locales
```
