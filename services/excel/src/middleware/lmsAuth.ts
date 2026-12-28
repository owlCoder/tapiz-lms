/**
 * Auth for the generating routes. The only caller is the LMS web app (browser), with the signed-in
 * user's LMS access token, verified with EXCEL_LMS_JWT_SECRET (= apps/api's JWT_SECRET).
 *
 * `EXCEL_AUTH_MODE=report` is for the rollout only: a request that would be rejected is logged and
 * let through, so the service can be deployed before every caller sends a token. Any other value,
 * including an unset variable, enforces.
 */
import { createLmsAuth } from "@stative/service-kit/lmsAuth";

export { STAFF_ROLES } from "@stative/service-kit/lmsAuth";

export const requireLmsUser = createLmsAuth({
  jwtSecretEnv: "EXCEL_LMS_JWT_SECRET",
  authModeEnv: "EXCEL_AUTH_MODE",
  logTag: "excel-auth",
});
