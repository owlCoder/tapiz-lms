import { StatusByCode, ErrorCode } from "../../../../shared/errorCode";
import { Err, Ok, Result } from "../../../../shared/result";
import { IAccessHelper } from "../../../../Domain/services/scoresheet/access_helper/IAccessHelper";
import { IBulkGradeImportService } from "../../../../Domain/services/scoresheet/IBulkGradeImportService";
import { IScoreSheetBaseRepository } from "../../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { IScoreCellRepository } from "../../../../Domain/repositories/scoresheet/IScoreCellRepository";
import { IScoreRowRepository } from "../../../../Domain/repositories/scoresheet/IScoreRowRepository";
import { IEnrollmentQueryRepository } from "../../../../Domain/repositories/subject/IEnrollmentQueryRepository";
import { ScoreSheet } from "../../../../Domain/models/ScoreSheet";
import { ScoreCellValueDto } from "../../../../Domain/dto/scoresheet/ScoreSheetPayloadDto";
import {
  BulkGradeCommitError,
  BulkGradeCommitResult,
  BulkGradeCommitRow,
  BulkGradePreviewResult,
  BulkGradePreviewRow,
} from "../../../../Domain/dto/scoresheet/BulkGradeImportDto";
import { invalidate } from "../../../../Infrastructure/cache/cacheHelper";
import { cacheKey } from "../../../../shared/cacheKey";
import {
  ColumnSpec, RawGradeRow, StudentLookup,
  extractRows, normalizeIdentifier, validateGradeRows,
} from "./gradeRowValidation";

/** Loaded context shared by preview and commit (sheet + target column + enrolled lookup). */
interface ImportContext {
  sheet: ScoreSheet;
  column: ColumnSpec;
  lookup: StudentLookup;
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
    if ("headerError" in extracted) return Err(extracted.headerError, StatusByCode[ErrorCode.VALIDATION]);

    const rows = validateGradeRows(extracted.rows, column, lookup);
    return Ok(this.summarizePreview(sheetId, column, rows));
  }

  async commit(
    assistantId: number, sheetId: number, columnId: number, rows: BulkGradeCommitRow[],
  ): Promise<Result<BulkGradeCommitResult>> {
    const ctxResult = await this.loadContext(assistantId, sheetId, columnId);
    if (!ctxResult.ok) return ctxResult;
    const { sheet, column, lookup } = ctxResult.value;

    // Re-validate exactly as preview does — never trust client-supplied status.
    const validated = validateGradeRows(toRawRows(rows), column, lookup);

    const errors: BulkGradeCommitError[] = [];
    const toWrite: ScoreCellValueDto[] = [];

    for (const row of validated) {
      if (row.status === "error") {
        errors.push({ studentIdentifier: row.studentIdentifier, error: row.error ?? "Greška" });
        continue;
      }
      const rowIdResult = await this.resolveRowId(sheet, row);
      if (!rowIdResult.ok) {
        errors.push({ studentIdentifier: row.studentIdentifier, error: rowIdResult.error });
        continue;
      }
      toWrite.push({ rowId: rowIdResult.value, columnId, value: row.value });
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
    if (!sheet) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);

    if (!(await this.accessHelper.checkAccess(assistantId, sheet.subject.id)))
      return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    if (sheet.isLocked) return Err("SHEET_LOCKED", 423);

    const col = sheet.columns.find(c => c.id === columnId);
    if (!col) return Err("Kolona nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (col.type !== "number")
      return Err("Uvoz ocena je dozvoljen samo za numeričke kolone", StatusByCode[ErrorCode.VALIDATION]);

    const enrolledResult = await this.enrollmentQueryRepo.findEnrolledStudents(sheet.subject.id);
    if (!enrolledResult.ok) return enrolledResult;

    const enrolledByIndex = new Map<string, number>();
    for (const s of enrolledResult.value) {
      // CSV format: "PR 1/2024" — derived from smer, indexNumber, enrollmentYear
      const key = normalizeIdentifier(`${s.smer} ${s.indexNumber}/${s.enrollmentYear}`);
      enrolledByIndex.set(key, s.id);
    }

    return Ok({
      sheet,
      column: { id: col.id, name: col.name, maxPoints: col.maxPoints },
      lookup: { enrolledByIndex },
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

  /** Find the score row for the resolved student on this sheet, creating it if absent. */
  private async resolveRowId(sheet: ScoreSheet, row: BulkGradePreviewRow): Promise<Result<number>> {
    const studentId = row.resolvedStudentId;
    if (studentId === null) return Err("Student nije razrešen", StatusByCode[ErrorCode.VALIDATION]);

    const existing = sheet.rows.find(r => r.studentId === studentId);
    if (existing) return Ok(existing.id);

    const addResult = await this.rowRepo.addRow({
      sheet,
      studentId,
      indexNumber: row.studentIdentifier,
      position: sheet.rows.length,
    });
    if (!addResult.ok) return addResult;
    sheet.rows.push(addResult.value); // keep position counter and dedup consistent within this commit
    return Ok(addResult.value.id);
  }

  /** Best-effort cache busting for each student whose row was written. */
  private async invalidateWrittenRows(sheet: ScoreSheet, written: ScoreCellValueDto[]): Promise<void> {
    const studentIdByRow = new Map<number, number | null>(sheet.rows.map(r => [r.id, r.studentId]));
    const studentIds = new Set<number>();
    for (const w of written) {
      const sid = studentIdByRow.get(w.rowId);
      if (sid != null) studentIds.add(sid);
    }
    await Promise.all(
      Array.from(studentIds).map(sid => invalidate(cacheKey("sheet", sheet.id, "student", sid))),
    );
  }
}

/** Map commit DTO rows to the raw shape the pure validator expects. */
function toRawRows(rows: BulkGradeCommitRow[]): RawGradeRow[] {
  return rows.map(r => ({ studentIdentifier: r.studentIdentifier.trim(), value: r.value.trim() }));
}
