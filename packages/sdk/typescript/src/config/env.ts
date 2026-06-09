import { configureTapizSdkConfig, TapizSdkConfigOverrides } from "./sdkConfig";

export interface TapizSdkEnv {
  VITE_API_URL: string;
  VITE_EXCEL_API_URL: string;
  VITE_PDF_API_URL: string;
  VITE_PROD_URL?: string;
  VITE_DEV_ENV?: string;
  VITE_QR_EXPIRY?: string;
}

let configuredEnv: Partial<TapizSdkEnv> = {};

function readImportMetaEnv(): Partial<TapizSdkEnv> {
  try {
    const metaEnv = (import.meta as unknown as { env?: Partial<TapizSdkEnv> }).env;
    return metaEnv ?? {};
  } catch {
    return {};
  }
}

function resolveEnvValue(key: keyof TapizSdkEnv): string | undefined {
  return configuredEnv[key] ?? readImportMetaEnv()[key];
}

export interface ConfigureTapizSdkOptions {
  env?: Partial<TapizSdkEnv>;
  config?: TapizSdkConfigOverrides;
}

export function configureTapizSdk(options: Partial<TapizSdkEnv> | ConfigureTapizSdkOptions): void {
  if ("env" in options || "config" in options) {
    configuredEnv = { ...configuredEnv, ...(options.env ?? {}) };
    if (options.config) configureTapizSdkConfig(options.config);
    return;
  }

  configuredEnv = { ...configuredEnv, ...options };
}

export function getTapizSdkEnv(): TapizSdkEnv {
  const VITE_API_URL = resolveEnvValue("VITE_API_URL");
  const VITE_EXCEL_API_URL = resolveEnvValue("VITE_EXCEL_API_URL");
  const VITE_PDF_API_URL = resolveEnvValue("VITE_PDF_API_URL");

  const missing = [
    ["VITE_API_URL", VITE_API_URL],
    ["VITE_EXCEL_API_URL", VITE_EXCEL_API_URL],
    ["VITE_PDF_API_URL", VITE_PDF_API_URL],
  ].filter(([, value]) => !value).map(([key]) => key);

  if (missing.length) {
    throw new Error(`[tapiz-sdk] Missing required SDK env values: ${missing.join(", ")}. Call configureTapizSdk(...) before using API services.`);
  }

  return {
    VITE_API_URL: VITE_API_URL!,
    VITE_EXCEL_API_URL: VITE_EXCEL_API_URL!,
    VITE_PDF_API_URL: VITE_PDF_API_URL!,
    VITE_PROD_URL: resolveEnvValue("VITE_PROD_URL"),
    VITE_DEV_ENV: resolveEnvValue("VITE_DEV_ENV"),
    VITE_QR_EXPIRY: resolveEnvValue("VITE_QR_EXPIRY"),
  };
}

export const env = new Proxy({} as TapizSdkEnv, {
  get(_target, prop: string) {
    return getTapizSdkEnv()[prop as keyof TapizSdkEnv];
  },
});
