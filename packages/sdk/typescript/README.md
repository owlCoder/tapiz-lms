# @tapizlabs/sdk

Typed frontend SDK for Tapiz API communication.

## Structure

```txt
src/
  lib/          SDK runtime configuration
  services/     shared HTTP clients and cross-cutting services
  resources/    domain API resources used by apps
  features/     domain contracts/models/schemas still shared with the app
  models/       global models
  shared/       shared DTOs/types
  types/        global utility types
```

## Usage from React UI

```ts
import { subjectService } from "@tapizlabs/sdk/resources/subjects/subjectService";
import { configureTapizSdk } from "@tapizlabs/sdk";
```

Build:

```bash
npm install
npm run build
```
