import { configureTapizSdk } from "@tapizlabs/sdk/config";
import { env } from "./env";

export function configureAppSdk(appEnv: typeof env) {
  return configureTapizSdk({
    baseUrls: {
      restApi: appEnv.restApiUrl,
      excelApi: appEnv.excelApiUrl,
      pdfApi: appEnv.pdfApiUrl,
      storageApi: appEnv.storageApiUrl,
      authApi: appEnv.authApiUrl,
      prodUrl: appEnv.prodUrl,
    },
    runtime: { devEnv: appEnv.devEnv, qrExpirySeconds: appEnv.qrExpirySeconds },
  });
}

configureAppSdk(env);
