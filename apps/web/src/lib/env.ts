import { z } from "zod";

const envSchema = z.object({
  VITE_API_URL: z.string().url(),
  VITE_EXCEL_API_URL: z.string().url(),
  VITE_PDF_API_URL: z.string().url(),
  VITE_PROD_URL: z.string().url().optional(),
  VITE_DEV_ENV: z.string().optional(),
  VITE_QR_EXPIRY: z.string().optional(),
});

const parsed = envSchema.safeParse(import.meta.env);

if (!parsed.success) {
  const missing = parsed.error.issues.map(i => i.path.join(".")).join(", ");
  throw new Error(`[env] Missing or invalid env variables: ${missing}`);
}

export const env = parsed.data;
