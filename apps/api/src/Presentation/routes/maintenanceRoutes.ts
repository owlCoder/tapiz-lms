import { Hono } from "hono";
import type { IMaintenanceService } from "@Domain/services/maintenance/IMaintenanceService";
import { authenticate, authorize } from "@Presentation/middleware/auth";
import { sendError } from "@Presentation/middleware/errorHandler";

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
    const body = await c.req.json().catch(() => ({}));
    const durationMinutes = Number(body.durationMinutes);
    if (!durationMinutes || isNaN(durationMinutes) || durationMinutes < 1 || durationMinutes > 60) {
      return sendError(c, "durationMinutes mora biti između 1 i 60", 400);
    }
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