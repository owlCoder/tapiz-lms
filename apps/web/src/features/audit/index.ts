export { AuditLogTable } from "./components/AuditLogTable";
export { AuditActionFilter } from "./components/AuditActionFilter";
import { auditService as sdkAuditService } from "@tapizlabs/sdk/audit";
import type { AuditPageResult } from "./models/auditModels";

export type { AuditLogEntry, AuditPageResult, AuditAction } from "./models/auditModels";

type AuditResponse = { data: AuditPageResult };

function normalizeAuditResponse(response: { data: unknown }): AuditResponse {
  return { data: response.data as AuditPageResult };
}

export const auditService = {
  getAll: async (page = 1, limit = 50, action?: string, universityId?: number, facultyId?: number) =>
    normalizeAuditResponse(await sdkAuditService.getAll(page, limit, action, universityId, facultyId)),
  getForMyFaculty: async (page = 1, limit = 50, action?: string) =>
    normalizeAuditResponse(await sdkAuditService.getForMyFaculty(page, limit, action)),
};
