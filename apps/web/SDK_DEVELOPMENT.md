# SDK development mode

`tapiz-reactjs-ui` is configured to use your local SDK checkout by default:

```json
{
  "@tapizlabs/sdk": "file:../tapiz-sdk"
}
```

This is the preferred local development mode because every app install uses your current local SDK version, not the published npm package.

## Local SDK mode

```bash
npm run sdk:use-local
npm install
```

While editing SDK source, keep the SDK build watcher running:

```bash
cd ../tapiz-sdk
npm run dev:watch
```

## Registry SDK mode

Use this only when you want to test the published package exactly as production consumers will receive it:

```bash
npm run sdk:use-registry
npm install
```

To check which mode is active:

```bash
npm run sdk:version
```
