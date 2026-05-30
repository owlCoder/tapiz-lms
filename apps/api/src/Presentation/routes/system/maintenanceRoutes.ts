import { Hono } from "hono";
import type { IMaintenanceService } from "../../../Domain/services/maintenance/IMaintenanceService";
import { authenticate, authorize } from "../../middleware/auth";
import { parseBody } from "../../middleware/validate";
import { maintenanceStartBodySchema } from "../../schemas/maintenanceSchemas";

export function createMaintenanceRouter(maintenanceService: IMaintenanceService): Hono {
  const r = new Hono();

  // GET /api/maintenance/status — public, polled by all clients
  r.get("/status", async (c) => {
    const state = await maintenanceService.getState();
    if (!state) {
      return c.json({ isActive: false, expiresAt: null, activatedBy: null });
    }
    return c.json({
      isActive: true,
      expiresAt: state.expiresAt,
      activatedBy: state.activatedBy,
    });
  });

  // POST /api/maintenance/start — assistant only
  r.post("/start", authenticate, authorize("super_admin"), async (c) => {
    const user = c.get("user");
    const body = await parseBody(c, maintenanceStartBodySchema);
    const durationMinutes = body.durationMinutes;
    const state = await maintenanceService.start(durationMinutes, user.sub);
    return c.json({ isActive: true, expiresAt: state.expiresAt, activatedBy: state.activatedBy }, 201);
  });

  // POST /api/maintenance/stop — assistant only
  r.post("/stop", authenticate, authorize("super_admin"), async (c) => {
    await maintenanceService.stop();
    return c.json({ isActive: false });
  });

  return r;
}
