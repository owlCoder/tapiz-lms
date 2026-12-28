# @stative/sdk

[![npm version](https://img.shields.io/npm/v/@stative/sdk.svg)](https://www.npmjs.com/package/@stative/sdk)
[![CI](https://github.com/owlCoder/tapiz-sdk/actions/workflows/ci.yml/badge.svg)](https://github.com/owlCoder/tapiz-sdk/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/@stative/sdk.svg)](./LICENSE)
[![types](https://img.shields.io/npm/types/@stative/sdk.svg)](https://www.npmjs.com/package/@stative/sdk)

Framework-agnostic TypeScript SDK for Tapiz frontends.

The SDK contains API clients, contracts, error handling and runtime configuration for Tapiz services. It does not depend on React, Angular, Vue, or any UI framework.

## Install

```bash
npm install @stative/sdk
```

This package now lives in the `tapiz-lms` monorepo at `packages/sdk/typescript` and is linked into `apps/web` via npm workspaces automatically — no local `file:` dependency needed for in-monorepo development.

## Publish workflow

This package is ready for public npm publishing.

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run pack:check
npm publish --access public
```

For scoped public npm packages, the package uses:

```json
{
  "publishConfig": {
    "access": "public"
  }
}
```

Release version helpers:

```bash
npm run release:patch
npm run release:minor
npm run release:major
```

Then push the tag and publish through GitHub Releases or run `npm publish --access public` locally.

## Local development with apps/web

For day-to-day development, `apps/web` consumes this package directly via the npm workspace link — editing source here is picked up immediately. Keep the build watcher running in a second terminal while editing SDK source, since `apps/web` imports the built `dist/` output:

```bash
cd packages/sdk/typescript
npm run dev:watch
```

`apps/web`'s `prebuild` script also rebuilds this workspace before every `vite build`, so a plain build always picks up local changes.

## Configure

```ts
// src/lib/env.ts
const raw = import.meta.env;
export const env = {
  restApiUrl: raw.VITE_TAPIZ_REST_API_URL as string,
  excelApiUrl: raw.VITE_TAPIZ_EXCEL_API_URL as string,
  pdfApiUrl: raw.VITE_TAPIZ_PDF_API_URL as string,
  prodUrl: raw.VITE_TAPIZ_PROD_URL as string | undefined,
  devEnv: raw.VITE_TAPIZ_DEV_ENV as string | undefined,
  qrExpirySeconds: raw.VITE_TAPIZ_QR_EXPIRY_SECONDS as string | undefined,
};

// src/lib/tapizSdk.ts
import { createTapizSdk } from "@stative/sdk";
import { env } from "./env";

export const tapiz = createTapizSdk({
  baseUrls: {
    restApi: env.restApiUrl,
    excelApi: env.excelApiUrl,
    pdfApi: env.pdfApiUrl,
    prodUrl: env.prodUrl,
  },
  runtime: {
    devEnv: env.devEnv,
    qrExpirySeconds: env.qrExpirySeconds,
  },
});
```

You can also configure once and import resource clients directly:

```ts
import { configureTapizSdk } from "@stative/sdk/config";
import { authService } from "@stative/sdk/auth";

configureTapizSdk({
  baseUrls: {
    restApi: "https://api.tapiz.rs/api",
    excelApi: "https://tapiz-excel-api.vercel.app",
    pdfApi: "https://tapiz-pdf-api.vercel.app",
  },
});

await authService.login("demo@example.com", "password");
```

## Public imports

Prefer public SDK entrypoints instead of deep file paths:

```ts
import { authService } from "@stative/sdk/auth";
import { subjectService } from "@stative/sdk/subjects";
import { scoreSheetService, excelService } from "@stative/sdk/score-sheets";
import { documentService } from "@stative/sdk/documents";
import apiClient from "@stative/sdk/client";
import type { TapizSdkConfig } from "@stative/sdk/config";
```

Available resource entrypoints include:

```txt
@stative/sdk/activity-log
@stative/sdk/admin
@stative/sdk/analytics
@stative/sdk/attendance
@stative/sdk/audit
@stative/sdk/auth
@stative/sdk/contracts
@stative/sdk/dashboard
@stative/sdk/documents
@stative/sdk/drafts
@stative/sdk/faculty-manager
@stative/sdk/forms
@stative/sdk/grades
@stative/sdk/knowledge
@stative/sdk/materials
@stative/sdk/news
@stative/sdk/notifications
@stative/sdk/oauth
@stative/sdk/office-hours
@stative/sdk/posts
@stative/sdk/reports
@stative/sdk/score-sheets
@stative/sdk/settings
@stative/sdk/students
@stative/sdk/subjects
@stative/sdk/todos
```

## React example

```ts
// src/lib/tapiz.ts
import { createTapizSdk } from "@stative/sdk";
import { env } from "./env";

export const tapiz = createTapizSdk({
  baseUrls: {
    restApi: env.restApiUrl,
    excelApi: env.excelApiUrl,
    pdfApi: env.pdfApiUrl,
    prodUrl: env.prodUrl,
  },
  runtime: {
    devEnv: env.devEnv,
    qrExpirySeconds: env.qrExpirySeconds,
  },
});
```

```ts
import { useMutation } from "@tanstack/react-query";
import { tapiz } from "../../lib/tapiz";

export function useLogin() {
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      tapiz.auth.login(email, password),
  });
}
```

## Angular example

```ts
// app/tapiz-api.service.ts
import { Injectable } from "@angular/core";
import { from } from "rxjs";
import { createTapizSdk } from "@stative/sdk";

const tapiz = createTapizSdk({
  baseUrls: {
    restApi: "https://api.tapiz.rs/api",
    excelApi: "https://tapiz-excel-api.vercel.app",
    pdfApi: "https://tapiz-pdf-api.vercel.app",
  },
});

@Injectable({ providedIn: "root" })
export class TapizApiService {
  login(email: string, password: string) {
    return from(tapiz.auth.login(email, password));
  }

  getSubjects() {
    return from(tapiz.subjects.getAll());
  }
}
```

## Runtime adapters

Browser adapters are provided by default. For SSR, tests, or non-browser runtimes, pass explicit adapters:

```ts
createTapizSdk({
  baseUrls: {
    restApi: "https://api.tapiz.rs/api",
    excelApi: "https://tapiz-excel-api.vercel.app",
    pdfApi: "https://tapiz-pdf-api.vercel.app",
  },
  storage: {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
    removeItem: (key) => memory.delete(key),
  },
  events: {
    dispatch: (eventName) => console.info("Tapiz event", eventName),
  },
  downloads: {
    downloadBlob: async (blob, filename) => {
      // SSR/test/desktop-specific file handling goes here.
    },
  },
});
```

## Error handling

Axios errors are normalized into `TapizApiError` by the SDK client.

```ts
import { TapizApiError } from "@stative/sdk/errors";

try {
  await tapiz.subjects.getAll();
} catch (error) {
  if (error instanceof TapizApiError) {
    console.error(error.status, error.code, error.message, error.details);
  }
}
```

## Development

```bash
npm install
npm run typecheck
npm test
npm run build
```

`prepublishOnly` runs typecheck and build before publishing.
