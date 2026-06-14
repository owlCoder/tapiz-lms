import { z } from "zod";

export const ScoreSheetBodySchema = z.object({
  sheetName:    z.string().max(200).optional(),
  subjectName:  z.string().max(200).optional(),
  academicYear: z.string().max(20).optional(),
  columns: z.array(z.object({
    id:        z.union([z.string().max(100), z.number()]),
    name:      z.string().max(200),
    maxPoints: z.number().nullable().optional(),
    type:      z.string().max(50).optional(),
    isHidden:  z.boolean().optional(),
  })).max(100),
  rows: z.array(z.object({
    studentName:   z.string().max(200).optional(),
    indexNumber:   z.string().max(50).optional(),
    computedCells: z.record(z.string().max(100), z.unknown()).optional(),
  })).max(2000),
});

export type ScoreSheetBody = z.infer<typeof ScoreSheetBodySchema>;
export type ColumnDef      = ScoreSheetBody["columns"][number];
export type RowDef         = ScoreSheetBody["rows"][number];
