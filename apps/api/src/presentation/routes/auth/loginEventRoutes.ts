import { Hono } from "hono";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  loginEventContractManifest, authSignInHistoryContract,
} from "../../contracts/auth/loginEventContracts";
import type { ILoginAnomalyService } from "../../../Domain/services/auth/login/ILoginAnomalyService";
import type { UserRole } from "../../../Domain/types";

export function createLoginEventRouter(loginAnomalyService: ILoginAnomalyService): Hono {
  const r = new Hono();

  mountContractRouter(r, loginEventContractManifest, {
    authSignInHistory: async (c) => {
      const user = c.get("user");
      // Scope is the token's own identity. There is no path or query parameter naming an account,
      // so no caller can read another person's sign-in history.
      const events = await loginAnomalyService.getRecentForUser(user.sub, user.role as UserRole);
      return respond(c, authSignInHistoryContract, 200, events.map((e) => ({
        id: e.id,
        ipPrefix: e.ipPrefix,
        device: e.device,
        method: e.method,
        isNewDevice: e.isNewDevice,
        createdAt: e.createdAt.toISOString(),
      })));
    },
  });

  return r;
}
