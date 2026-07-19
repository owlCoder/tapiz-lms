import { z } from "zod";

export const departmentQuotaParamSchema = z.object({
  departmentId: z.coerce.number().int().positive(),
});

export const upsertDepartmentQuotaSchema = z.object({
  maxStorageBytes: z.number().int().positive().nullable().optional(),
  maxLicenseSeats: z.number().int().positive().nullable().optional(),
});
