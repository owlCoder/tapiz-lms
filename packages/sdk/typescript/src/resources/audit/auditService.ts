import { auditApi } from "../../client/generatedApi";
import type { AuditGetAllActionEnum } from "../../generated/api/audit-api";

export const auditService = {
  getAll: (page = 1, limit = 50, action?: string, universityId?: number, facultyId?: number) =>
    auditApi.auditGetAll(page, limit, action as AuditGetAllActionEnum | undefined, universityId, facultyId),

  getForMyFaculty: (page = 1, limit = 50, action?: string) =>
    auditApi.auditGetForFaculty(page, limit, action as AuditGetAllActionEnum | undefined),
};
