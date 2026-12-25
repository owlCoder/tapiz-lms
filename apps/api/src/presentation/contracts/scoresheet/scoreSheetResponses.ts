import { z } from "zod";

/** Mirrors the legacy handlers' `{ ok: true }` body (PUT cells, PATCH columns/rows, DELETE columns/rows,
 *  PATCH rename/lock/unlock, POST restore-snapshot). */
export const okResultSchema = z.object({
  ok: z.literal(true),
});

// ── Shared nested shapes (mirror `Domain/dto/scoresheet/ScoreSheetViewDto.ts`) ──────────────

const sheetColumnViewSchema = z.object({
  id: z.int(),
  name: z.string(),
  type: z.enum(["text", "number", "formula"]),
  maxPoints: z.number().nullable(),
  passThreshold: z.number().nullable(),
  position: z.int(),
  formula: z.string().nullable(),
  isHidden: z.boolean(),
  studentVisible: z.boolean(),
  releaseAt: z.string().nullable(),
});

/**
 * Student-facing column shape. Deliberately NOT `sheetColumnViewSchema`: `studentVisible` and
 * `releaseAt` are staff scheduling metadata, and a column that reaches a student has already
 * passed both gates, so echoing them back would leak an assistant's unpublished plan (e.g.
 * "results land Friday 18:00") to every enrolled student.
 */
const studentSheetColumnViewSchema = sheetColumnViewSchema.omit({
  studentVisible: true,
  releaseAt: true,
});

const sheetRowViewSchema = z.object({
  id: z.int(),
  position: z.int(),
  studentId: z.int().nullable(),
  studentName: z.string().nullable(),
  indexNumber: z.string().nullable(),
  transferredFromYear: z.string().nullable(),
  computedCells: z.record(z.string(), z.string()),
});

/** Mirrors `SheetFullView` — the shape returned by `getSheet` (assistant detail view). */
export const sheetFullViewSchema = z.object({
  id: z.int(),
  name: z.string(),
  academicYear: z.string(),
  isLocked: z.boolean().optional(),
  subject: z.object({ id: z.int(), name: z.string(), code: z.string() }),
  columns: z.array(sheetColumnViewSchema),
  rows: z.array(sheetRowViewSchema),
});

/** Mirrors `StudentSheetView` — the shape returned by `getSheetForStudent`. */
export const studentSheetViewSchema = z.object({
  sheetId: z.int(),
  sheetName: z.string(),
  academicYear: z.string(),
  subjectName: z.string(),
  subjectCode: z.string(),
  columns: z.array(studentSheetColumnViewSchema),
  row: z.object({
    studentName: z.string().nullable(),
    indexNumber: z.string().nullable(),
    computedCells: z.record(z.string(), z.string()),
  }).nullable(),
});

/** Mirrors `Domain/dto/scoresheet/SubjectWithSheets.ts`. */
const subjectWithSheetsSchema = z.object({
  subject: z.object({ id: z.int(), name: z.string(), code: z.string(), absenceThreshold: z.int() }),
  sheets: z.array(z.object({ id: z.int(), name: z.string(), academicYear: z.string() })),
});

export const subjectWithSheetsListSchema = z.array(subjectWithSheetsSchema);

// ── Sheet (assistant CRUD) ──────────────────────────────────────────────────────────────────

/**
 * Mirrors the raw `Domain/models/ScoreSheet.ts` row as returned by `listBySubject`
 * (`ScoreSheetBaseRepository.listBySubject`): the bare sheet columns plus `columns: ScoreColumn[]`
 * (each a flat row — `sheet` back-reference is never populated on this path). No `subject`,
 * `assistant`, or `rows` — those fields exist on the TS class but are left `undefined` by this
 * repo method, so `c.json()` drops them from the wire payload.
 */
const scoreColumnFlatSchema = z.object({
  id: z.int(),
  name: z.string(),
  type: z.enum(["text", "number", "formula"]),
  formula: z.string().nullable(),
  position: z.int(),
  maxPoints: z.number().nullable(),
  passThreshold: z.number().nullable(),
  isHidden: z.boolean(),
  studentVisible: z.boolean(),
  releaseAt: z.string().nullable(),
  sheet_id: z.int(),
});

const scoreSheetListItemSchema = z.object({
  id: z.int(),
  name: z.string(),
  academicYear: z.string(),
  isActive: z.boolean(),
  isLocked: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  subject_id: z.int(),
  assistant_id: z.int(),
  columns: z.array(scoreColumnFlatSchema),
});

export const scoreSheetListSchema = z.array(scoreSheetListItemSchema);

/**
 * Mirrors the raw `Domain/models/ScoreSheet.ts` row as returned by `createSheet`
 * (`SheetService.createSheet` re-fetches via `getSheetFull` after insert): bare sheet columns,
 * `subject` (id/name/code + any other subject row fields — populated), `columns: ScoreColumn[]`
 * (flat rows), `rows: ScoreRow[]` each with `cells: ScoreCell[]` (each cell's `column` is the
 * full flat `ScoreColumn`, `row` is never set). `assistant` is left `undefined` by this path and
 * is therefore dropped by `c.json()` — intentionally NOT in this schema.
 */
const scoreCellOnCreateSchema = z.object({
  id: z.int(),
  value: z.string().nullable(),
  column: scoreColumnFlatSchema,
});

const scoreRowOnCreateSchema = z.object({
  id: z.int(),
  position: z.int(),
  studentId: z.int().nullable(),
  studentName: z.string().nullable(),
  indexNumber: z.string().nullable(),
  transferredFromYear: z.string().nullable(),
  cells: z.array(scoreCellOnCreateSchema),
});

export const scoreSheetCreatedSchema = z.object({
  id: z.int(),
  name: z.string(),
  academicYear: z.string(),
  isActive: z.boolean(),
  isLocked: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  subject: z.record(z.string(), z.unknown()),
  columns: z.array(scoreColumnFlatSchema),
  rows: z.array(scoreRowOnCreateSchema),
});

// ── Column / Row (assistant mutations that return the created entity) ──────────────────────

/** Mirrors the flat `Domain/models/ScoreColumn.ts` row returned by `ScoreColumnRepository.addColumn`
 *  (`sheet` relation is never populated on this path). */
export const scoreColumnSchema = scoreColumnFlatSchema;

/** Mirrors the flat `Domain/models/ScoreRow.ts` row returned by `ScoreRowRepository.addRow`
 *  (`sheet`/`cells` relations are never populated on this path). */
export const scoreRowSchema = z.object({
  id: z.int(),
  position: z.int(),
  studentId: z.int().nullable(),
  studentName: z.string().nullable(),
  indexNumber: z.string().nullable(),
  transferredFromYear: z.string().nullable(),
  sheet_id: z.int(),
});

// ── Enrollment / transfer ───────────────────────────────────────────────────────────────────

/** Mirrors `EnrollmentService.importStudents`'s `{ added, updated }` result. */
export const importStudentsResultSchema = z.object({
  added: z.int(),
  updated: z.int(),
});

/** Mirrors `ColumnService.copyColumnsFromSheet`'s `{ copied, skipped }` result. */
export const copyColumnsResultSchema = z.object({
  copied: z.int(),
  skipped: z.int(),
});

/** Mirrors `Domain/dto/scoresheet/ScoreSheetPayloadDto.ts`'s `ScoreTransferResultDto`. */
export const transferResultSchema = z.object({
  transferred: z.int(),
});

// ── Bulk grade import ────────────────────────────────────────────────────────────────────────

const bulkGradeRowErrorCodeSchema = z.enum([
  "MISSING_IDENTIFIER",
  "DUPLICATE_IN_FILE",
  "STUDENT_NOT_FOUND",
  "VALUE_REQUIRED",
  "VALUE_NOT_A_NUMBER",
  "VALUE_NEGATIVE",
  "VALUE_EXCEEDS_MAX",
  "STUDENT_UNRESOLVED",
  "ROW_NOT_FOUND",
]);

const errorParamsSchema = z.record(z.string(), z.union([z.string(), z.number()])).optional();

/** Mirrors `Domain/dto/scoresheet/BulkGradeImportDto.ts`'s `BulkGradePreviewResult`. */
export const bulkGradePreviewResultSchema = z.object({
  sheetId: z.int(),
  columnId: z.int(),
  columnName: z.string(),
  totalRows: z.int(),
  okCount: z.int(),
  errorCount: z.int(),
  rows: z.array(z.object({
    rowIndex: z.int(),
    studentIdentifier: z.string(),
    resolvedStudentId: z.int().nullable(),
    value: z.string(),
    status: z.enum(["ok", "error"]),
    errorCode: bulkGradeRowErrorCodeSchema.optional(),
    errorParams: errorParamsSchema,
  })),
});

/** Mirrors `Domain/dto/scoresheet/BulkGradeImportDto.ts`'s `BulkGradeCommitResult`. */
export const bulkGradeCommitResultSchema = z.object({
  applied: z.int(),
  skipped: z.int(),
  errors: z.array(z.object({
    studentIdentifier: z.string(),
    errorCode: bulkGradeRowErrorCodeSchema,
    errorParams: errorParamsSchema,
  })),
});

// ── Versioning ───────────────────────────────────────────────────────────────────────────────

/** Mirrors `Domain/models/SheetVersion.ts` as returned by `SheetVersionBaseRepository`
 *  (wire shape: `Date` fields serialize to ISO strings; `snapshot` is reconstructed to the full
 *  object before being attached). `parentVersionId`/`createdByName` are optional on the class. */
export const sheetVersionSchema = z.object({
  id: z.int(),
  label: z.string(),
  snapshot: z.union([z.record(z.string(), z.unknown()), z.array(z.unknown())]),
  parentVersionId: z.int().nullish(),
  isFullSnapshot: z.boolean(),
  createdAt: z.string(),
  createdByName: z.string().optional(),
});

export const sheetVersionListSchema = z.array(sheetVersionSchema);

// ── Distribution (grade histogram / cohort analytics) ───────────────────────────────────────

/** Mirrors `Domain/dto/scoresheet/ScoreDistribution.ts`. */
const scoreHistogramBucketSchema = z.object({
  bucketStart: z.number(),
  bucketEnd: z.number(),
  count: z.int(),
});

const scoreColumnDistributionSchema = z.object({
  columnId: z.int(),
  columnName: z.string(),
  maxPoints: z.number().nullable(),
  passThreshold: z.number().nullable(),
  gradedCount: z.int(),
  ungradedCount: z.int(),
  mean: z.number().nullable(),
  median: z.number().nullable(),
  passRate: z.number().nullable(),
  buckets: z.array(scoreHistogramBucketSchema),
});

export const scoreDistributionSchema = z.object({
  sheetId: z.int(),
  columns: z.array(scoreColumnDistributionSchema),
});

export const scoreChangeListSchema = z.array(z.object({
  id: z.number().int(),
  rowId: z.number().int(),
  columnId: z.number().int(),
  columnName: z.string(),
  indexNumber: z.string().nullable(),
  studentName: z.string().nullable(),
  oldValue: z.string().nullable(),
  newValue: z.string().nullable(),
  source: z.enum(["manual", "import", "transfer", "quiz"]),
  changedByName: z.string().nullable(),
  changedAt: z.string(),
}));
