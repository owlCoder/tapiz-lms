import { Hono } from "hono";
import type { IReportBaseService } from "@Domain/services/report/IReportBaseService";
import { authenticate, authorize } from "@Presentation/middleware/auth";
import { sendError } from "@Presentation/middleware/errorHandler";

export function createReportRouter(reportService: IReportBaseService): Hono {
  const r = new Hono();
  const svc = reportService;

  r.get("/weekly", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.buildReport(c.get("user").sub, 7);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ period: "weekly", reports: result.value });
  });

  r.get("/monthly", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.buildReport(c.get("user").sub, 30);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ period: "monthly", reports: result.value });
  });

  return r;
}
