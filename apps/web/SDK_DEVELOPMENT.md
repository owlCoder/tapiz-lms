# SDK development mode

`@tapizlabs/sdk` lives in this monorepo at `packages/sdk/typescript` and is wired to `apps/web` via npm workspaces — no separate checkout or local-file linking is needed.

While editing SDK source, keep the SDK build watcher running:

```bash
cd ../../packages/sdk/typescript
npm run dev:watch
```

`apps/web`'s `prebuild` script (`npm run build --workspace=@tapizlabs/sdk`) rebuilds the workspace SDK before `vite build`, so a plain `npm run build` always picks up local SDK changes.

To test against the published npm package instead of the workspace build, bump the version pin in `apps/web/package.json`'s `@tapizlabs/sdk` dependency and run `npm install` from the `tapiz-lms` root.
