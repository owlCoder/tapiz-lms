import { z } from "zod";

export const departmentUsageRowSchema = z.object({
  departmentId: z.int(),
  departmentName: z.string(),
  maxStorageBytes: z.int().nullable(),
  maxLicenseSeats: z.int().nullable(),
  activeStudentCount: z.int(),
});

export const departmentUsageListSchema = z.array(departmentUsageRowSchema);
