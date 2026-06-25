import { Hono } from "hono";
import type { IMaintenanceService } from "../../../Domain/services/maintenance/IMaintenanceService";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import {
  maintenanceContractManifest,
  maintenanceStartContract,
  maintenanceStatusContract,
  maintenanceStopContract,
} from "../../contracts/system/systemContracts";
import { respond } from "../../contracts/respond";

export function createMaintenanceRouter(maintenanceService: IMaintenanceService): Hono {
  const r = new Hono();

  mountContractRouter(r, maintenanceContractManifest, {
    // GET /api/maintenance/status — public, polled by all clients
    maintenanceStatus: async (c) => {
      const state = await maintenanceService.getState();
      if (!state) {
        return respond(c, maintenanceStatusContract, 200, { isActive: false, expiresAt: null, activatedBy: null });
      }
      return respond(c, maintenanceStatusContract, 200, {
        isActive: true,
        expiresAt: state.expiresAt,
        activatedBy: state.activatedBy,
      });
    },

    // POST /api/maintenance/start — super_admin only
    maintenanceStart: async (c, { body }) => {
      const user = c.get("user");
      const durationMinutes = body.durationMinutes;
      const state = await maintenanceService.start(durationMinutes, user.sub);
      return respond(c, maintenanceStartContract, 201, {
        isActive: true,
        expiresAt: state.expiresAt,
        activatedBy: state.activatedBy,
      });
    },

    // POST /api/maintenance/stop — super_admin only
    maintenanceStop: async (c) => {
      await maintenanceService.stop();
      return respond(c, maintenanceStopContract, 200, { isActive: false });
    },
  });

  return r;
}
