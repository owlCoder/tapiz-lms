import { z } from "zod";

export const departmentQuotaSchema = z.object({
  departmentId: z.int(),
  maxStorageBytes: z.int().nullable(),
  maxLicenseSeats: z.int().nullable(),
  updatedAt: z.string().nullable(),
});
