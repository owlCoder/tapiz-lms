import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { DepartmentQuotaService } from "../../../Application/services/admin/DepartmentQuotaService";
import type { IDepartmentRepository } from "../../../Domain/repositories/institution/IDepartmentRepository";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { departmentQuotaContractManifest, departmentQuotaGetContract, departmentQuotaUpsertContract } from "../../contracts/admin/departmentQuotaContracts";
import { departmentUsageContractManifest, departmentUsageListContract } from "../../contracts/admin/departmentUsageContracts";
import { respond } from "../../contracts/respond";

export function createDepartmentQuotaRouter(quotaService: DepartmentQuotaService, departmentRepo: IDepartmentRepository): Hono {
  const r = new Hono();

  mountContractRouter(r, departmentUsageContractManifest, {
    departmentUsageList: async (c, { params }) => {
      const user = c.get("user");
      if (user.role === "faculty_manager" && user.facultyId !== params.facultyId) {
        return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      }
      const result = await quotaService.getFacultyDepartmentUsage(params.facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, departmentUsageListContract, 200, result.value);
    },
  });

  /** super_admin has no facultyId claim — resolve it from the department row itself; FM is scoped to its own JWT claim. */
  async function resolveFacultyId(c: import("hono").Context, departmentId: number): Promise<number | null> {
    const user = c.get("user");
    if (user.role === "faculty_manager") return user.facultyId;
    const department = await departmentRepo.findById(departmentId);
    return department.ok && department.value ? department.value.facultyId : null;
  }

  mountContractRouter(r, departmentQuotaContractManifest, {
    departmentQuotaGet: async (c, { params }) => {
      const facultyId = await resolveFacultyId(c, params.departmentId);
      if (!facultyId) return sendError(c, structuredError(MessageCode.DEPARTMENT_NOT_FOUND), 404);
      const result = await quotaService.getQuota(params.departmentId, facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, departmentQuotaGetContract, 200, result.value);
    },

    departmentQuotaUpsert: async (c, { params, body }) => {
      const facultyId = await resolveFacultyId(c, params.departmentId);
      if (!facultyId) return sendError(c, structuredError(MessageCode.DEPARTMENT_NOT_FOUND), 404);
      const result = await quotaService.upsertQuota(params.departmentId, facultyId, body, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, departmentQuotaUpsertContract, 200, result.value);
    },
  });

  return r;
}
