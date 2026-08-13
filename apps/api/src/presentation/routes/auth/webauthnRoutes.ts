import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import type { IWebauthnService } from "../../../Domain/services/auth/webauthn/IWebauthnService";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import {
  webauthnContractManifest,
  webauthnDeleteCredentialContract,
  webauthnListCredentialsContract,
  webauthnLoginBeginContract,
  webauthnLoginFinishContract,
  webauthnRegisterBeginContract,
  webauthnRegisterFinishContract,
} from "../../contracts/auth/webauthnContracts";
import { respond } from "../../contracts/respond";
import { assertLoginResultShape } from "../../contracts/auth/authResponses";
import { SuccessCode, DevHintBySuccessCode } from "../../../shared/successCode";
import { recordSignIn } from "./recordSignIn";
import type { UserRole } from "../../../Domain/types";
import type { ILoginAnomalyService } from "../../../Domain/services/auth/login/ILoginAnomalyService";
import { setTokenResponseNoStore } from "./tokenResponseHeaders";

export function createWebauthnRouter(
  webauthnService: IWebauthnService,
  loginAnomalyService?: ILoginAnomalyService,
): Hono {
  const r = new Hono();

  mountContractRouter(r, webauthnContractManifest, {
    webauthnListCredentials: async (c) => {
      const user = c.get("user");
      const result = await webauthnService.listCredentials(user.sub, user.role as UserRole);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, webauthnListCredentialsContract, 200, result.value);
    },

    webauthnRegisterBegin: async (c) => {
      const user = c.get("user");
      // Identity comes entirely from the verified token: the user handle written into the
      // authenticator must describe the signed-in account, never one named in the request.
      const result = await webauthnService.beginRegistration({
        id: user.sub,
        role: user.role as UserRole,
        email: user.email,
        displayName: `${user.firstName} ${user.lastName}`.trim() || user.email,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, webauthnRegisterBeginContract, 200, result.value);
    },

    webauthnRegisterFinish: async (c, { body }) => {
      const user = c.get("user");
      const result = await webauthnService.finishRegistration(
        {
          id: user.sub,
          role: user.role as UserRole,
          email: user.email,
          displayName: `${user.firstName} ${user.lastName}`.trim() || user.email,
        },
        body.credential,
        body.label,
      );
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, webauthnRegisterFinishContract, 201, result.value);
    },

    webauthnLoginBegin: async (c) => {
      const result = await webauthnService.beginAuthentication();
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, webauthnLoginBeginContract, 200, result.value);
    },

    webauthnLoginFinish: async (c, { body }) => {
      const result = await webauthnService.finishAuthentication(body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await recordSignIn(c, loginAnomalyService, result.value, "passkey");
      setTokenResponseNoStore(c);
      return respond(c, webauthnLoginFinishContract, 200, assertLoginResultShape(result.value));
    },

    webauthnDeleteCredential: async (c, { params }) => {
      const user = c.get("user");
      // Scoped to the caller: a credential id alone must not be enough to revoke someone else's key.
      const result = await webauthnService.deleteCredential(params.id, user.sub, user.role as UserRole);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, webauthnDeleteCredentialContract, 200, {
        code: SuccessCode.PASSKEY_REMOVED,
        message: DevHintBySuccessCode[SuccessCode.PASSKEY_REMOVED],
      });
    },
  });

  return r;
}
