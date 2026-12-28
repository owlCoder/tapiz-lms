# SDK development mode

`@stative/sdk` lives in this monorepo at `packages/sdk/typescript` and is wired to `apps/web` via npm workspaces — no separate checkout or local-file linking is needed.

While editing SDK source, keep the SDK build watcher running:

```bash
cd ../../packages/sdk/typescript
npm run dev:watch
```

`apps/web`'s `prebuild` script (`npm run build --workspace=@stative/sdk`) rebuilds the workspace SDK before `vite build`, so a plain `npm run build` always picks up local SDK changes.
