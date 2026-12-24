import { MessageCode, StatusByMessageCode } from "../../../../shared/errorCode";
import { Err, Ok, Result, ErrCode } from "../../../../shared/result";
import { IAccessHelper } from "../../../../Domain/services/scoresheet/access_helper/IAccessHelper";
import { IBulkGradeImportService } from "../../../../Domain/services/scoresheet/IBulkGradeImportService";
import { IScoreSheetBaseRepository } from "../../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { IScoreCellRepository } from "../../../../Domain/repositories/scoresheet/IScoreCellRepository";
import { IScoreRowRepository } from "../../../../Domain/repositories/scoresheet/IScoreRowRepository";
import { IEnrollmentQueryRepository } from "../../../../Domain/repositories/subject/IEnrollmentQueryRepository";
import { ScoreSheet } from "../../../../Domain/models/ScoreSheet";
import { ScoreCellValueDto } from "../../../../Domain/dto/scoresheet/ScoreSheetPayloadDto";
import {
  BulkGradeCommitError, BulkGradeCommitResult, BulkGradeCommitRow, BulkGradePreviewResult, BulkGradePreviewRow
} from "../../../../Domain/dto/scoresheet/BulkGradeImportDto";
import { invalidateMany } from "../../../../Infrastructure/cache/cacheHelper";
import { cacheKey } from "../../../../shared/cacheKey";
import {
  ColumnSpec, RawGradeRow, StudentLookup, extractRows, normalizeIdentifier, validateGradeRows
} from "./gradeRowValidation";

/** Loaded context shared by preview and commit (sheet + target column + enrolled lookup). */
interface ImportContext {
  sheet: ScoreSheet;
  column: ColumnSpec;
  lookup: StudentLookup;
  /** Display values for rows the import has to create, keyed by student id. */
  students: Map<number, { studentName: string; indexNumber: string }>;
}

export class BulkGradeImportService implements IBulkGradeImportService {
  constructor(
    private readonly sheetBaseRepo: IScoreSheetBaseRepository,
    private readonly cellRepo: IScoreCellRepository,
    private readonly rowRepo: IScoreRowRepository,
    private readonly enrollmentQueryRepo: IEnrollmentQueryRepository,
    private readonly accessHelper: IAccessHelper,
  ) {}

  async preview(
    assistantId: number, sheetId: number, columnId: number, csv: string,
  ): Promise<Result<BulkGradePreviewResult>> {
    const ctxResult = await this.loadContext(assistantId, sheetId, columnId);
    if (!ctxResult.ok) return ctxResult;
    const { column, lookup } = ctxResult.value;

    const extracted = extractRows(csv);
    if ("headerError" in extracted) return Err(extracted.headerError, StatusByMessageCode[extracted.headerError.code]);

    const rows = validateGradeRows(extracted.rows, column, lookup);
    return Ok(this.summarizePreview(sheetId, column, rows));
  }

  async commit(
    assistantId: number, sheetId: number, columnId: number, rows: BulkGradeCommitRow[],
  ): Promise<Result<BulkGradeCommitResult>> {
    const ctxResult = await this.loadContext(assistantId, sheetId, columnId);
    if (!ctxResult.ok) return ctxResult;
    const { sheet, column, lookup, students } = ctxResult.value;

    // Re-validate exactly as preview does — never trust client-supplied status.
    const validated = validateGradeRows(toRawRows(rows), column, lookup);

    const errors: BulkGradeCommitError[] = [];
    const okRows = validated.filter((r) => r.status !== "error");
    for (const r of validated) {
      if (r.status === "error") {
        errors.push({ studentIdentifier: r.studentIdentifier, errorCode: r.errorCode ?? "STUDENT_UNRESOLVED", errorParams: r.errorParams });
      }
    }

    // Batch-insert rows that are not yet in the sheet (avoids N+1 INSERTs).
    let rowByStudentId = new Map(sheet.rows.map((r) => [r.studentId, r]));
    const needsInsert = okRows.filter((r) => r.resolvedStudentId !== null && !rowByStudentId.has(r.resolvedStudentId));
    if (needsInsert.length > 0) {
      const batchResult = await this.rowRepo.addRows(
        needsInsert.map((r, i) => ({
          sheet,
          studentId: r.resolvedStudentId!,
          ...students.get(r.resolvedStudentId!),
          position: sheet.rows.length + i,
        })),
      );
      if (!batchResult.ok) return batchResult;
      sheet.rows.push(...batchResult.value);
      rowByStudentId = new Map(sheet.rows.map((r) => [r.studentId, r]));
    }

    const toWrite: ScoreCellValueDto[] = [];
    for (const row of okRows) {
      if (row.resolvedStudentId === null) {
        errors.push({ studentIdentifier: row.studentIdentifier, errorCode: "STUDENT_UNRESOLVED" });
        continue;
      }
      const existing = rowByStudentId.get(row.resolvedStudentId);
      if (!existing) {
        errors.push({ studentIdentifier: row.studentIdentifier, errorCode: "ROW_NOT_FOUND" });
        continue;
      }
      toWrite.push({ rowId: existing.id, columnId, value: row.value });
    }

    if (toWrite.length > 0) {
      const writeResult = await this.cellRepo.upsertCells(toWrite);
      if (!writeResult.ok) return writeResult;
      await this.invalidateWrittenRows(sheet, toWrite);
    }

    return Ok({ applied: toWrite.length, skipped: errors.length, errors });
  }

  // ── private helpers ──────────────────────────────────────────────────────────

  /** Loads the sheet, enforces the SAME access + lock checks as CellService, and
   *  resolves the target column + enrolled-student lookup. */
  private async loadContext(
    assistantId: number, sheetId: number, columnId: number,
  ): Promise<Result<ImportContext>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return ErrCode(MessageCode.SHEET_NOT_FOUND);

    if (!(await this.accessHelper.checkAccess(assistantId, sheet.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    if (sheet.isLocked) return ErrCode(MessageCode.SHEET_LOCKED);

    const col = sheet.columns.find(c => c.id === columnId);
    if (!col) return ErrCode(MessageCode.COLUMN_NOT_FOUND);
    if (col.type !== "number")
      return ErrCode(MessageCode.IMPORT_ONLY_NUMERIC_COLUMNS);

    const enrolledResult = await this.enrollmentQueryRepo.findEnrolledStudents(sheet.subject.id);
    if (!enrolledResult.ok) return enrolledResult;

    const enrolledByIndex = new Map<string, number>();
    const students: ImportContext["students"] = new Map();
    for (const s of enrolledResult.value) {
      // CSV format: "PR 1/2024" — derived from smer, indexNumber, enrollmentYear
      const key = normalizeIdentifier(`${s.smer} ${s.indexNumber}/${s.enrollmentYear}`);
      enrolledByIndex.set(key, s.id);
      students.set(s.id, {
        studentName: `${s.lastName} ${s.firstName}`,
        indexNumber: `${s.smer} ${s.indexNumber}/${s.enrollmentYear}`,
      });
    }

    return Ok({
      sheet,
      column: { id: col.id, name: col.name, maxPoints: col.maxPoints },
      lookup: { enrolledByIndex },
      students,
    });
  }

  private summarizePreview(
    sheetId: number, column: ColumnSpec, rows: BulkGradePreviewRow[],
  ): BulkGradePreviewResult {
    const okCount = rows.filter(r => r.status === "ok").length;
    return {
      sheetId,
      columnId: column.id,
      columnName: column.name,
      totalRows: rows.length,
      okCount,
      errorCount: rows.length - okCount,
      rows,
    };
  }

  /** Best-effort cache busting for each student whose row was written. */
  private async invalidateWrittenRows(sheet: ScoreSheet, written: ScoreCellValueDto[]): Promise<void> {
    const studentIdByRow = new Map<number, number | null>(sheet.rows.map(r => [r.id, r.studentId]));
    const studentIds = new Set<number>();
    for (const w of written) {
      const sid = studentIdByRow.get(w.rowId);
      if (sid != null) studentIds.add(sid);
    }
    await invalidateMany(Array.from(studentIds).map(sid => cacheKey("sheet", sheet.id, "student", sid)));
  }
}

/** Map commit DTO rows to the raw shape the pure validator expects. */
function toRawRows(rows: BulkGradeCommitRow[]): RawGradeRow[] {
  return rows.map(r => ({ studentIdentifier: r.studentIdentifier.trim(), value: r.value.trim() }));
}
