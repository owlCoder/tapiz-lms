import { Hono } from "hono";
import type { IMaintenanceService } from "../../../Domain/services/maintenance/IMaintenanceService";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import {
  maintenanceCancelScheduleContract,
  maintenanceContractManifest,
  maintenanceScheduleContract,
  maintenanceStartContract,
  maintenanceStatusContract,
  maintenanceStopContract,
} from "../../contracts/system/systemContracts";
import { respond } from "../../contracts/respond";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode, StatusByMessageCode } from "../../../shared/errorCode";

export function createMaintenanceRouter(maintenanceService: IMaintenanceService): Hono {
  const r = new Hono();

  mountContractRouter(r, maintenanceContractManifest, {
    // GET /api/maintenance/status — public, polled by all clients
    maintenanceStatus: async (c) => {
      const [state, scheduled] = await Promise.all([maintenanceService.getState(), maintenanceService.getScheduled()]);
      return respond(c, maintenanceStatusContract, 200, {
        isActive: state !== null,
        expiresAt: state?.expiresAt ?? null,
        activatedBy: state?.activatedBy ?? null,
        scheduledStartAt: scheduled?.scheduledStartAt ?? null,
        scheduledDurationMinutes: scheduled?.scheduledDurationMinutes ?? null,
        scheduledMessage: scheduled?.message ?? null,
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
        scheduledStartAt: null,
        scheduledDurationMinutes: null,
        scheduledMessage: null,
      });
    },

    // POST /api/maintenance/stop — super_admin only
    maintenanceStop: async (c) => {
      await maintenanceService.stop();
      return respond(c, maintenanceStopContract, 200, { isActive: false });
    },

    // POST /api/maintenance/schedule — super_admin only
    maintenanceSchedule: async (c, { body }) => {
      if (body.scheduledStartAt <= Date.now()) {
        return sendError(c, structuredError(MessageCode.SCHEDULED_TIME_IN_PAST), StatusByMessageCode[MessageCode.SCHEDULED_TIME_IN_PAST]);
      }
      const user = c.get("user");
      const state = await maintenanceService.schedule(body.scheduledStartAt, body.scheduledDurationMinutes, body.message ?? null, user.sub);
      return respond(c, maintenanceScheduleContract, 201, {
        scheduledStartAt: state.scheduledStartAt,
        scheduledDurationMinutes: state.scheduledDurationMinutes,
        scheduledMessage: state.message,
      });
    },

    // POST /api/maintenance/schedule/cancel — super_admin only
    maintenanceCancelSchedule: async (c) => {
      await maintenanceService.cancelScheduled();
      return respond(c, maintenanceCancelScheduleContract, 200, { scheduled: false });
    },
  });

  return r;
}
