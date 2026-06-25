# tapiz-lms/apps/web

Frontend za **Tapiz LMS** — platformu za praćenje prisustva i akademsko upravljanje na
univerzitetskim kursevima. React/TypeScript klijent koji konzumira `apps/api` (isti `tapiz-lms` monorepo; ranije zaseban repo [`tapiz-rest-api`](https://github.com/owlCoder/tapiz-rest-api)).

🔗 [tapiz.site](https://tapiz.site)

## Stack

- **React + TypeScript** (Vite), feature-based arhitektura
- **React Query** za server state
- **`@tapizlabs/sdk`** — svi API pozivi idu kroz SDK (nikad raw `axios`/`fetch`)
- **`@tapizlabs/ui`** design system za sve UI primitive
- **Tailwind**, i18n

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

## Komande

```bash
npm install
npm run dev
npm run lint && npm run typecheck && npm run audit:cycles && npm run audit:locales
```
