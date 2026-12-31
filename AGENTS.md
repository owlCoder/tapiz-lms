# Tapiz LMS: rules for agents

Learning management system for faculties: attendance, grades, exams, materials and forms.
npm workspaces monorepo, Node.js 24, TypeScript. The API runs on Hono with Drizzle, MySQL (TiDB
in production) and Valkey; the web app is React with Vite.

Start with [MAP.md](MAP.md). Setup is in the [README](README.md#development). Before you change a
part, read its rules:

| Part | Rules |
| --- | --- |
| `apps/api` | [apps/api/AGENTS.md](apps/api/AGENTS.md) |
| `apps/web` | [apps/web/AGENTS.md](apps/web/AGENTS.md), [design guide](docs/design-guide.md) |
| `services/*` | [services/CLAUDE.md](services/CLAUDE.md) |

## Never

- Delete entered results, or anything that holds them. Subjects are archived, not removed.
- Use real student data in tests, fixtures, screenshots, issues or commits.
- Commit `.env` files, keys or passwords. The repository is public.
- Hand-edit `packages/sdk/*/src/generated/`. Change the contract and regenerate.
- Add rate limiting (the reason is in [apps/api/AGENTS.md](apps/api/AGENTS.md)).

## Production

- A push to `main` deploys to production. Push only when asked.
- A schema change needs a migration that is reviewed and approved as its own step.
- The API is CommonJS and Vercel cannot `require()` an ES module, although local Node can. Before
  releasing an API dependency change, run the built function with
  `node --no-experimental-require-module`, and check `/api/health` after the deploy.
- The API has to keep working both as Vercel functions and as a standalone Node server.
- The Android apps live on the `android` branch and installed copies still call the API, so their
  requests and responses stay backward compatible.

## Checks

```sh
npm run typecheck --workspace=apps/api && npm run lint --workspace=apps/api && npm test --workspace=apps/api
npm test --workspace=@stative/sdk
npm run lint --workspace=apps/web && npm run typecheck --workspace=apps/web && npm test --workspace=apps/web
npm run audit:locales --workspace=apps/web && npm run audit:cycles --workspace=apps/web
npm run generate:contracts:check
```

Run the checks of the parts you changed, and all of them before a release. After changing SQL or
the schema, also run `npm run test:tidb --workspace=apps/api`.

## Git

- Commit messages and pull request descriptions carry no `Co-Authored-By`, "Generated with" or
  any other trace of an AI tool.
- Commit and push only when asked.
