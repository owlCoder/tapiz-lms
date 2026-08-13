import { Hono } from "hono";
import type { IReportBaseService } from "../../../Domain/services/report/IReportBaseService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { reportContractManifest, reportMonthlyContract, reportWeeklyContract } from "../../contracts/report/reportContracts";
import { respond } from "../../contracts/respond";

export function createReportRouter(reportService: IReportBaseService): Hono {
  const r = new Hono();

  mountContractRouter(r, reportContractManifest, {
    reportWeekly: async (c) => {
      const result = await reportService.buildReport(c.get("user").sub, 7);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, reportWeeklyContract, 200, { period: "weekly", reports: result.value });
    },

    reportMonthly: async (c) => {
      const result = await reportService.buildReport(c.get("user").sub, 30);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, reportMonthlyContract, 200, { period: "monthly", reports: result.value });
    },
  });

  return r;
}
