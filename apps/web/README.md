# tapiz-lms/apps/web

Frontend za **Tapiz LMS** — React/TypeScript klijent za praćenje nastave,
prisustva i akademsko upravljanje. Konzumira `apps/api` iz istog monorepo-a
preko `@tapizlabs/sdk`.

🔗 [tapizlms.vercel.app](https://tapizlms.vercel.app)

## Stack

- **React + TypeScript** (Vite), feature-based arhitektura
- **React Query** za server state
- **`@tapizlabs/sdk`** — svi API pozivi idu kroz SDK (nikad raw `axios`/`fetch`)
- **`@tapizlabs/ui`** design system za sve UI primitive
- **Tailwind**, i18n

## Lokalni razvoj

```bash
npm run dev                 # http://localhost:5173
npm run --workspace=apps/api dev # API: http://localhost:3001
```

`apps/web/.env` već pokazuje na lokalni API. Za SDK izmjene vidi
[`SDK_DEVELOPMENT.md`](SDK_DEVELOPMENT.md).

## Struktura

```
src/pages/                     kompozicija stranica (container sloj)
src/features/<feature>/        components / hooks / models po funkcionalnosti
src/shared/                    deljeni UI, hooks, tipovi, layout
src/lib/tapizSdk.ts            jedina SDK instanca (export `tapiz`)
```

- Svi API pozivi → `@tapizlabs/sdk` subpath servisi (`auth`, `attendance`, `grades`, …).
- Prezentacione komponente primaju props; hooks/container koriste query/router/toast.
- UI primitive isključivo iz `@tapizlabs/ui` (`FormError`, `InfoBanner`, `BaseModal`, …).

Detaljna pravila su u [`CLAUDE.md`](CLAUDE.md).
Kanonski popis implementiranih funkcija je u
[`../../../_local/reference/lms/tapiz-lms-features.md`](../../../_local/reference/lms/tapiz-lms-features.md);
`src/features` folderi su tehničke granice i nisu zaseban product roadmap.

## Komande

```bash
npm install
npm run dev
npm run lint && npm run typecheck && npm run audit:cycles && npm run audit:locales
```
# Tapiz LMS web

## Feature integration boundaries

Feature barrels are the app-facing surface for feature UI, hooks, models, and service facades. The
SDK subpath imports (`@tapizlabs/sdk/<domain>`) are an intentional implementation dependency for
feature hooks and composition roots; they are not a second UI boundary. When a page or another
feature needs a service, it should import the facade from the owning feature barrel (for example,
`features/subjects`), while SDK subpaths remain inside that feature's hooks/components or are
re-exported explicitly by its barrel. This keeps product-facing dependencies discoverable without
forcing SDK transport types into feature components.
