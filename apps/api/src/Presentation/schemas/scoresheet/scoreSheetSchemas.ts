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
  snapshot: z.object({
    id: z.number().int(),
    name: z.string(),
    academicYear: z.string(),
    isLocked: z.boolean().optional(),
    subject: z.object({ id: z.number().int(), name: z.string(), code: z.string() }),
    columns: z.array(z.object({
      id: z.number().int(),
      name: z.string(),
      type: z.enum(["text", "number", "formula"]),
      maxPoints: z.number().nullable(),
      passThreshold: z.number().nullable().optional().default(null),
      position: z.number().int(),
      formula: z.string().nullable(),
      isHidden: z.boolean().optional().default(false),
    })).max(200, "Previše kolona u snapshotu"),
    rows: z.array(z.object({
      id: z.number().int(),
      position: z.number().int(),
      studentId: z.number().nullable(),
      studentName: z.string().nullable(),
      indexNumber: z.string().nullable(),
      transferredFromYear: z.string().nullable(),
      computedCells: z.record(z.string(), z.string()),
    })).max(2000, "Previše redova u snapshotu"),
  }),
});

export const addColumnSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.string().min(1),
  maxPoints: z.number().nullable().optional(),
  passThreshold: z.number().nonnegative().nullable().optional(),
  formula: z.string().nullable().optional(),
});

export const updateColumnSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  maxPoints: z.number().nullable().optional(),
  passThreshold: z.number().nonnegative().nullable().optional(),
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

export const updateRowSchema = z.object({
  studentName: z.string().max(200).nullable().optional(),
  indexNumber: z.string().max(50).nullable().optional(),
});

export const transferSchema = z.object({
  sourceSheetId: z.number().int().positive(),
  targetSheetId: z.number().int().positive(),
  columnMapping: z.array(z.object({
    sourceColId: z.number().int().positive(),
    targetColId: z.number().int().positive(),
  })),
  studentIds: z.array(z.number().int().positive()).optional(),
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

// ── Bulk grade import ────────────────────────────────────────────────────────

/** Multipart context fields sent alongside the CSV file in the preview request. */
export const bulkGradeImportContextSchema = z.object({
  sheetId: z.coerce.number().int().positive(),
  columnId: z.coerce.number().int().positive(),
});

/** Commit request body: the target context plus the rows to apply. */
export const bulkGradeCommitSchema = z.object({
  sheetId: z.number().int().positive(),
  columnId: z.number().int().positive(),
  rows: z.array(z.object({
    studentIdentifier: z.string().min(1),
    value: z.string(),
  })).min(1, "Nema redova za upis"),
});
