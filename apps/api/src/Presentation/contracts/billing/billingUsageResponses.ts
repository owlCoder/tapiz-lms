import { z } from "zod";

export const billingUsageSnapshotSchema = z.object({
  boundType: z.enum(["faculty", "university"]),
  boundId: z.int(),
  activeStudentCount: z.int(),
  storageBytesUsed: z.int(),
  storageBytesQuota: z.int().nullable(),
  periodStart: z.string(),
  periodEnd: z.string(),
});
