export interface TapizSdkAuthConfig {
  refreshThresholdSeconds: number;
  refreshableRoles: readonly string[];
  authEndpoints: readonly string[];
  safe401Endpoints: readonly string[];
  tokenStorageKey: string;
  userStorageKey: string;
  facultyLogoUrlStorageKey: string;
  authUpdatedEventName: string;
}

export interface TapizSdkScoreSheetConfig {
  maxVersions: number;
  localVersionStorageKeyPrefix: string;
  autoVersionCreatedByName: string;
}

export interface TapizSdkConfig {
  auth: TapizSdkAuthConfig;
  scoreSheets: TapizSdkScoreSheetConfig;
}

export interface TapizSdkConfigOverrides {
  auth?: Partial<TapizSdkAuthConfig>;
  scoreSheets?: Partial<TapizSdkScoreSheetConfig>;
}

const DEFAULT_SDK_CONFIG: TapizSdkConfig = {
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
    userStorageKey: "user",
    facultyLogoUrlStorageKey: "facultyLogoUrl",
    authUpdatedEventName: "auth-updated",
  },
  scoreSheets: {
    maxVersions: 30,
    localVersionStorageKeyPrefix: "sheet_versions",
    autoVersionCreatedByName: "Auto",
  },
};

let configuredSdkConfig: TapizSdkConfigOverrides = {};

function mergeSdkConfig(config: TapizSdkConfigOverrides): TapizSdkConfig {
  return {
    auth: {
      ...DEFAULT_SDK_CONFIG.auth,
      ...config.auth,
    },
    scoreSheets: {
      ...DEFAULT_SDK_CONFIG.scoreSheets,
      ...config.scoreSheets,
    },
  };
}

export function configureTapizSdkConfig(config: TapizSdkConfigOverrides): void {
  configuredSdkConfig = {
    ...configuredSdkConfig,
    ...config,
    auth: {
      ...configuredSdkConfig.auth,
      ...config.auth,
    },
    scoreSheets: {
      ...configuredSdkConfig.scoreSheets,
      ...config.scoreSheets,
    },
  };
}

export function getTapizSdkConfig(): TapizSdkConfig {
  return mergeSdkConfig(configuredSdkConfig);
}
