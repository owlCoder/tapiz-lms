# @tapizlabs/sdk

Internal Tapiz frontend SDK. Contains typed API services extracted from `tapiz-reactjs-ui`.

## Install locally

```bash
cd ../tapiz-sdk
npm install
npm run build

cd ../tapiz-reactjs-ui
npm install
```

`tapiz-reactjs-ui` currently references this package via:

```json
"@tapizlabs/sdk": "file:../tapiz-sdk"
```

## Configure in React app

The React app calls `configureTapizSdk(...)` from `src/lib/tapizSdk.ts`.

```ts
import { configureTapizSdk } from "@tapizlabs/sdk";

configureTapizSdk({
  VITE_API_URL: import.meta.env.VITE_API_URL,
  VITE_EXCEL_API_URL: import.meta.env.VITE_EXCEL_API_URL,
  VITE_PDF_API_URL: import.meta.env.VITE_PDF_API_URL,
});
```

The package is separate during development, but after Vite builds `tapiz-reactjs-ui`, SDK code is bundled into the same frontend output.
