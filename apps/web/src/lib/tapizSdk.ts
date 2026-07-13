import { createTapizSdk } from "@tapizlabs/sdk";
import { env } from "./env";

export const tapiz = createTapizSdk({
  baseUrls: {
    restApi: env.restApiUrl,
    excelApi: env.excelApiUrl,
    pdfApi: env.pdfApiUrl,
    storageApi: env.storageApiUrl,
    prodUrl: env.prodUrl,
  },
  runtime: {
    devEnv: env.devEnv,
    qrExpirySeconds: env.qrExpirySeconds,
  },
});
