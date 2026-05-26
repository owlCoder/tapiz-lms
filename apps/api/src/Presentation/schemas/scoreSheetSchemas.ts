import { z } from "zod";

const id = z.coerce.number().int().positive();

export const createSheetSchema = z.object({
  subjectId: z.number().int().positive(),
  name: z.string().min(1).max(100),
  academicYear: z.string().min(1),
});

export const renameSheetSchema = z.object({
  name: z.string().min(1).max(100),
});

export const restoreSnapshotSchema = z.object({
  snapshot: z.any(),
});

export const addColumnSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.string().min(1),
  maxPoints: z.number().nullable().optional(),
  formula: z.string().nullable().optional(),
});

export const updateColumnSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  maxPoints: z.number().nullable().optional(),
  formula: z.string().nullable().optional(),
  isHidden: z.boolean().optional(),
});

export const reorderColumnsSchema = z.object({
  orderedIds: z.array(z.number().int()),
});

export const setCellSchema = z.object({
  rowId: z.number().int(),
  columnId: z.number().int(),
  value: z.string().optional(),
});

export const addRowSchema = z.object({
  studentId: z.number().int().nullable().optional(),
  studentName: z.string().nullable().optional(),
  indexNumber: z.string().nullable().optional(),
});

export const transferSchema = z.object({
  sourceSheetId: z.number().int().positive(),
  targetSheetId: z.number().int().positive(),
  columnMapping: z.array(z.any()),
});

export const sheetIdParamSchema = z.object({
  id,
});

export const studentSheetIdParamSchema = z.object({
  sheetId: id,
});

export const rowIdParamSchema = z.object({
  rowId: id,
});

export const columnIdParamSchema = z.object({
  colId: id,
});

export const scoreSheetListQuerySchema = z.object({
  subjectId: id,
});
