import { z } from "zod";

const id = z.coerce.number().int().positive();

/** Formula length cap, kept in sync with `MAX_FORMULA_LENGTH` in the web score-sheet evaluator. */
const MAX_FORMULA_LENGTH = 1000;
const formula = z.string().max(MAX_FORMULA_LENGTH);

/** Largest realistic single-subject enrollment, matching `MAX_IMPORT_ROWS` in `StudentImportService`. */
const MAX_BULK_GRADE_ROWS = 300;

export const createSheetSchema = z.object({
  subjectId: z.number().int().positive(),
  name: z.string().min(1).max(100),
  academicYear: z.string().min(1),
});

export const renameSheetSchema = z.object({
  name: z.string().min(1).max(100),
});

export const addColumnSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.string().min(1),
  maxPoints: z.number().nullable().optional(),
  passThreshold: z.number().nonnegative().nullable().optional(),
  formula: formula.nullable().optional(),
});

export const updateColumnSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  maxPoints: z.number().nullable().optional(),
  passThreshold: z.number().nonnegative().nullable().optional(),
  formula: formula.nullable().optional(),
  // Assistant-side grid collapse — does NOT affect what students see.
  isHidden: z.boolean().optional(),
  // Student publication gates. `releaseAt` accepts an ISO datetime or null to clear the schedule.
  studentVisible: z.boolean().optional(),
  releaseAt: z.iso.datetime({ offset: true }).nullable().optional(),
});

export const reorderColumnsSchema = z.object({
  orderedIds: z.array(z.number().int()),
});

export const copyColumnsSchema = z.object({
  sourceSheetId: z.number().int().positive(),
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

export const scoreChangesQuerySchema = z.object({
  rowId: id.optional(),
});

export const sheetIdParamSchema = z.object({
  id,
});

export const columnIdOptionalQuerySchema = z.object({
  columnId: z.coerce.number().int().positive().optional(),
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
  })).min(1, "Nema redova za upis").max(MAX_BULK_GRADE_ROWS),
});
