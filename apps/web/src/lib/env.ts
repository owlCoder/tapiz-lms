import { z } from "zod";

const envSchema = z.object({
  VITE_TAPIZ_REST_API_URL: z.url(),
  VITE_TAPIZ_EXCEL_API_URL: z.url(),
  VITE_TAPIZ_PDF_API_URL: z.url(),
  // A path such as "/api" means the web app's own origin, which proxies to the API.
  VITE_TAPIZ_AUTH_API_URL: z.union([z.url(), z.string().startsWith("/")]).optional(),
  VITE_TAPIZ_PROD_URL: z.url().optional(),
  VITE_TAPIZ_SPECS_URL: z.url().optional(),
  VITE_TAPIZ_DEV_ENV: z.string().optional(),
  VITE_TAPIZ_QR_EXPIRY_SECONDS: z.string().optional(),
});

export function createEnv(source: unknown): {
  restApiUrl: string;
  excelApiUrl: string;
  pdfApiUrl: string;
  authApiUrl?: string;
  prodUrl?: string;
  specsUrl: string;
  devEnv?: string;
  qrExpirySeconds?: string;
} {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const invalidKeys = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ");
    throw new Error(`[env] Missing or invalid env variables: ${invalidKeys}`);
  }
  const raw = parsed.data;
  return {
    restApiUrl: raw.VITE_TAPIZ_REST_API_URL,
    excelApiUrl: raw.VITE_TAPIZ_EXCEL_API_URL,
    pdfApiUrl: raw.VITE_TAPIZ_PDF_API_URL,
    authApiUrl: raw.VITE_TAPIZ_AUTH_API_URL?.startsWith("/")
      ? `${window.location.origin}${raw.VITE_TAPIZ_AUTH_API_URL}`
      : raw.VITE_TAPIZ_AUTH_API_URL,
    prodUrl: raw.VITE_TAPIZ_PROD_URL,
    specsUrl: raw.VITE_TAPIZ_SPECS_URL ?? "https://specs.tapizlabs.com",
    devEnv: raw.VITE_TAPIZ_DEV_ENV,
    qrExpirySeconds: raw.VITE_TAPIZ_QR_EXPIRY_SECONDS,
  };
}

export const env = createEnv(import.meta.env);
