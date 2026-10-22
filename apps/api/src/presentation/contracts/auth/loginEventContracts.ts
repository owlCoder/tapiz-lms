import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import { loginEventListSchema } from "./loginEventResponses";

/**
 * Sign-in history (#159).
 *
 * Readable by every role and scoped entirely to the caller's own token — there is deliberately no
 * "view someone else's sign-ins" endpoint. An administrator who needs that has `audit_logs`; this
 * surface exists so a person can check their own account after receiving a new-sign-in email.
 */
export const authSignInHistoryContract = defineContract({
  operationId: "authSignInHistory",
  tags: ["auth"],
  method: "get",
  path: "/sign-ins",
  security: {
    type: "bearer",
    roles: ["student", "assistant", "faculty_manager", "super_admin"],
  },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({
    200: { json: loginEventListSchema },
  }, [401, 500]),
});

export const loginEventContractManifest = defineContractRouter({
  prefix: "/auth",
  routes: [authSignInHistoryContract],
});
