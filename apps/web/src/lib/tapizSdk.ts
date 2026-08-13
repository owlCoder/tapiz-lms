import { createTapizSdk } from "@tapizlabs/sdk";
import { env } from "./env";

export function createAppSdk(appEnv: typeof env) {
  return createTapizSdk({
    baseUrls: {
      restApi: appEnv.restApiUrl,
      excelApi: appEnv.excelApiUrl,
      pdfApi: appEnv.pdfApiUrl,
      storageApi: appEnv.storageApiUrl,
      prodUrl: appEnv.prodUrl,
    },
    runtime: { devEnv: appEnv.devEnv, qrExpirySeconds: appEnv.qrExpirySeconds },
  });
}

export const tapiz = createAppSdk(env);
