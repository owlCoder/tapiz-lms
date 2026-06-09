# @tapizlabs/sdk

Tapiz TypeScript SDK for frontend applications.

The package contains:

- `client/` — configured Axios client and token refresh handling
- `config/` — SDK environment configuration
- `resources/` — API modules grouped by backend domain
- `contracts/` — request/response DTOs, schemas, and shared domain types
- `models/`, `shared/`, `types/` — reusable SDK data types

## Usage

```ts
import { configureTapizSdk } from "@tapizlabs/sdk";
import { authService } from "@tapizlabs/sdk/resources/auth/authService";

configureTapizSdk({
  VITE_API_URL: import.meta.env.VITE_API_URL,
  VITE_EXCEL_API_URL: import.meta.env.VITE_EXCEL_API_URL,
  VITE_PDF_API_URL: import.meta.env.VITE_PDF_API_URL,
  VITE_PROD_URL: import.meta.env.VITE_PROD_URL,
  VITE_DEV_ENV: import.meta.env.VITE_DEV_ENV,
  VITE_QR_EXPIRY: import.meta.env.VITE_QR_EXPIRY,
});

await authService.login("user@example.com", "password");
```
