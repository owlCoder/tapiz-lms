import { configureTapizSdk, type TapizSdkConfig } from "../config/sdkConfig";
import { resources } from "../resources";

export function createTapizSdk(config: TapizSdkConfig): typeof resources {
  configureTapizSdk(config);
  return resources;
}

export type TapizSdk = ReturnType<typeof createTapizSdk>;
