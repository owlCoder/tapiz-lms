import { z } from "zod";

const studentImportRowSchema = z.object({
  rowIndex: z.number().int(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  smer: z.string(),
  indexNumber: z.string(),
  enrollmentYear: z.string(),
  grupa: z.string(),
  status: z.enum(["create", "conflict", "error"]),
  code: z.string().optional(),
  codeParams: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
});

export const studentImportPreviewSchema = z.object({
  totalRows: z.number().int(),
  createCount: z.number().int(),
  conflictCount: z.number().int(),
  errorCount: z.number().int(),
  rows: z.array(studentImportRowSchema),
});

export const studentImportCommitSchema = z.object({
  created: z.number().int(),
  skipped: z.number().int(),
  emailsSent: z.number().int(),
  emailsFailed: z.number().int(),
  rows: z.array(studentImportRowSchema),
});
