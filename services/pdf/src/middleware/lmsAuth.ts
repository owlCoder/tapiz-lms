/**
 * Auth for the generating routes. Two callers are accepted:
 *
 *  - apps/api (server-to-server) with `x-api-secret` = PDF_SERVICE_SECRET;
 *  - the LMS web app (browser) with the signed-in user's LMS access token, verified with
 *    PDF_LMS_JWT_SECRET (= apps/api's JWT_SECRET).
 *
 * `PDF_AUTH_MODE=report` is for the rollout only: a request that would be rejected is logged and
 * let through, so the service can be deployed before every caller sends a token. Any other value,
 * including an unset variable, enforces.
 */
import { createLmsAuth } from "@stative/service-kit/lmsAuth";

export { STAFF_ROLES } from "@stative/service-kit/lmsAuth";

export const requireLmsUser = createLmsAuth({
  jwtSecretEnv: "PDF_LMS_JWT_SECRET",
  authModeEnv: "PDF_AUTH_MODE",
  serviceSecretEnv: "PDF_SERVICE_SECRET",
  logTag: "pdf-auth",
});
