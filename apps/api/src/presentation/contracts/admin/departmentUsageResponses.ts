import { z } from "zod";

const departmentUsageSmerRowSchema = z.object({
  smer: z.string(),
  activeStudentCount: z.int(),
});

const departmentUsageRowSchema = z.object({
  departmentId: z.int(),
  departmentName: z.string(),
  maxStorageBytes: z.int().nullable(),
  maxLicenseSeats: z.int().nullable(),
  activeStudentCount: z.int(),
  bySmer: z.array(departmentUsageSmerRowSchema),
});

export const departmentUsageListSchema = z.array(departmentUsageRowSchema);
