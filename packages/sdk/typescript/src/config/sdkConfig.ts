import {
  createBrowserDownloadAdapter,
  createBrowserEventAdapter,
  createBrowserStorageAdapter,
} from "../adapters/defaultAdapters";

export interface TapizSdkConfig {
  baseUrls: {
    restApi: string;
    excelApi: string;
    pdfApi: string;
    storageApi?: string;
    prodUrl?: string;
  };
  runtime?: {
    devEnv?: string;
    qrExpirySeconds?: string;
  };
  auth?: {
    refreshThresholdSeconds?: number;
    refreshableRoles?: readonly string[];
    authEndpoints?: readonly string[];
    safe401Endpoints?: readonly string[];
    tokenStorageKey?: string;
    userStorageKey?: string;
    facultyLogoUrlStorageKey?: string;
    authUpdatedEventName?: string;
  };
  scoreSheets?: {
    maxVersions?: number;
    localVersionStorageKeyPrefix?: string;
    autoVersionCreatedByName?: string;
  };
  storage?: {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
  };
  events?: {
    /**
     * `detail` is optional so existing hosts keep working unchanged; it carries structured
     * context (e.g. why a session ended) for events that have something to say beyond "it
     * happened".
     */
    dispatch(eventName: string, detail?: unknown): void;
  };
  downloads?: {
    downloadBlob(blob: Blob, filename: string): void;
  };
}

export type ResolvedTapizSdkConfig = {
  baseUrls: {
    restApi: string;
    excelApi: string;
    pdfApi: string;
    storageApi?: string;
    prodUrl?: string;
  };
  runtime: {
    devEnv?: string;
    qrExpirySeconds?: string;
  };
  auth: {
    refreshThresholdSeconds: number;
    refreshableRoles: readonly string[];
    authEndpoints: readonly string[];
    safe401Endpoints: readonly string[];
    tokenStorageKey: string;
    refreshTokenStorageKey: string;
    userStorageKey: string;
    facultyLogoUrlStorageKey: string;
    authUpdatedEventName: string;
    /** Dispatched when a session ends involuntarily, carrying why, so the UI can explain it. */
    sessionEndedEventName: string;
  };
  scoreSheets: {
    maxVersions: number;
    localVersionStorageKeyPrefix: string;
    autoVersionCreatedByName: string;
  };
  storage: NonNullable<TapizSdkConfig["storage"]>;
  events: NonNullable<TapizSdkConfig["events"]>;
  downloads: NonNullable<TapizSdkConfig["downloads"]>;
};

const defaultSdkConfig = {
  runtime: {},
  auth: {
    refreshThresholdSeconds: 30 * 60,
    refreshableRoles: ["assistant", "student"],
    authEndpoints: [
      "/auth/login",
      "/auth/refresh",
      "/auth/register",
      "/auth/verify-2fa",
      "/auth/admin/totp/init",
      "/auth/admin/totp/confirm",
    ],
    safe401Endpoints: ["/auth/2fa/totp/confirm"],
    tokenStorageKey: "token",
    refreshTokenStorageKey: "refreshToken",
    userStorageKey: "user",
    facultyLogoUrlStorageKey: "facultyLogoUrl",
    authUpdatedEventName: "auth-updated",
    sessionEndedEventName: "session-ended",
  },
  scoreSheets: {
    maxVersions: 30,
    localVersionStorageKeyPrefix: "sheet_versions",
    autoVersionCreatedByName: "Auto",
  },
  storage: createBrowserStorageAdapter(),
  events: createBrowserEventAdapter(),
  downloads: createBrowserDownloadAdapter(),
} satisfies Omit<ResolvedTapizSdkConfig, "baseUrls">;

let configuredSdkConfig: TapizSdkConfig | null = null;

function assertBaseUrl(name: keyof TapizSdkConfig["baseUrls"], value: string | undefined): string {
  if (!value) {
    throw new Error(`[tapiz-sdk] Missing required SDK base URL: baseUrls.${name}. Call configureTapizSdk(...) or createTapizSdk(...) before using API services.`);
  }
  return value;
}

export function configureTapizSdk(config: TapizSdkConfig): void {
  configuredSdkConfig = {
    ...(configuredSdkConfig ?? {}),
    ...config,
    baseUrls: {
      ...(configuredSdkConfig?.baseUrls ?? {}),
      ...config.baseUrls,
    },
    runtime: {
      ...(configuredSdkConfig?.runtime ?? {}),
      ...config.runtime,
    },
    auth: {
      ...(configuredSdkConfig?.auth ?? {}),
      ...config.auth,
    },
    scoreSheets: {
      ...(configuredSdkConfig?.scoreSheets ?? {}),
      ...config.scoreSheets,
    },
    storage: config.storage ?? configuredSdkConfig?.storage,
    events: config.events ?? configuredSdkConfig?.events,
    downloads: config.downloads ?? configuredSdkConfig?.downloads,
  };
}

export function getTapizSdkConfig(): ResolvedTapizSdkConfig {
  const baseUrls = configuredSdkConfig?.baseUrls;

  return {
    baseUrls: {
      restApi: assertBaseUrl("restApi", baseUrls?.restApi),
      excelApi: assertBaseUrl("excelApi", baseUrls?.excelApi),
      pdfApi: assertBaseUrl("pdfApi", baseUrls?.pdfApi),
      storageApi: baseUrls?.storageApi,
      prodUrl: baseUrls?.prodUrl,
    },
    runtime: {
      ...defaultSdkConfig.runtime,
      ...configuredSdkConfig?.runtime,
    },
    auth: {
      ...defaultSdkConfig.auth,
      ...configuredSdkConfig?.auth,
    },
    scoreSheets: {
      ...defaultSdkConfig.scoreSheets,
      ...configuredSdkConfig?.scoreSheets,
    },
    storage: configuredSdkConfig?.storage ?? defaultSdkConfig.storage,
    events: configuredSdkConfig?.events ?? defaultSdkConfig.events,
    downloads: configuredSdkConfig?.downloads ?? defaultSdkConfig.downloads,
  };
}

export function resetTapizSdkConfigForTests(): void {
  configuredSdkConfig = null;
}
