import { StatusByCode, ErrorCode } from "../../../shared/errorCode";
import { Err, Ok, Result } from "../../../shared/result";
import { StudentSheetView, SheetColumnView } from "../../../Domain/dto/scoresheet/ScoreSheetViewDto";
import { SubjectWithSheets } from "../../../Domain/dto/scoresheet/SubjectWithSheets";
import { IScoreSheetBaseRepository } from "../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { IStudentSheetQueryRepository } from "../../../Domain/repositories/scoresheet/shared/IStudentSheetQueryRepository";
import { ISubjectEnrollmentRepository } from "../../../Domain/repositories/subject/ISubjectEnrollmentRepository";
import { IStudentSheetQueryService } from "../../../Domain/services/scoresheet/IStudentSheetQueryService";
import { getOrSet, invalidate, invalidatePattern } from "../../../Infrastructure/cache/cacheHelper";
import { FormulaHelper } from "../../../Domain/utils/formulaHelper";
import { ScoreSheet } from "../../../Domain/models/ScoreSheet";
import { cacheKey } from "../../../shared/cacheKey";

// 5 min: the per-student view is cheap to rebuild and is explicitly invalidated on every
// cell write (per student) and structural change (whole sheet), so a longer TTL is safe and
// cuts cold-cache DB load under bursty student access.
const SHEET_TTL = 5 * 60; // seconds

export class StudentSheetQueryService implements IStudentSheetQueryService {
  constructor(
    private studentSheetQueryRepo: IStudentSheetQueryRepository,
    private sheetBaseRepo: IScoreSheetBaseRepository,
    private enrollementRepo: ISubjectEnrollmentRepository,
  ) {}

  async listSubjectsWithSheetsForStudent(studentId: number): Promise<Result<SubjectWithSheets[]>> {
    return this.studentSheetQueryRepo.listSubjectsWithSheetsByStudentId(studentId);
  }

  async getSheetForStudent(studentId: number, sheetId: number): Promise<Result<StudentSheetView>> {
    const sheetCacheKey = cacheKey("sheet", sheetId, "student", studentId);
    try {
      const view = await getOrSet<StudentSheetView>(sheetCacheKey, SHEET_TTL, () =>
        this._fetchSheetView(studentId, sheetId),
      );
      return Ok(view);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "NOT_FOUND")
        return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
      if (err instanceof Error && err.message === "FORBIDDEN")
        return Err("Nemate pristup ovoj tabeli", StatusByCode[ErrorCode.FORBIDDEN]);
      // Valkey down — fall back directly to DB
      return this._fetchSheetViewAsResult(studentId, sheetId);
    }
  }

  /** Called by CellService after a cell write to bust this student's cached view. */
  async invalidateSheetCache(studentId: number, sheetId: number): Promise<void> {
    await invalidate(cacheKey("sheet", sheetId, "student", studentId));
  }

  /**
   * Bust every student's cached view of a sheet after a structural change (column/row add or
   * delete). Cold/admin path only — uses SCAN (O(N) over keys), so never call on a hot path.
   */
  async invalidateSheetCacheForAll(sheetId: number): Promise<void> {
    await invalidatePattern(cacheKey("sheet", sheetId, "student", "*"));
  }

  // ── private helpers ──────────────────────────────────────────────────────────

  /** Throws string-keyed errors so getOrSet propagates domain errors through the cache layer. */
  private async _fetchSheetView(studentId: number, sheetId: number): Promise<StudentSheetView> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) throw new Error(sheetResult.error);
    const sheet = sheetResult.value;
    if (!sheet) throw new Error("NOT_FOUND");

    const enrollmentResult = await this.enrollementRepo.findEnrollment(studentId, sheet.subject.id);
    if (!enrollmentResult.ok) throw new Error(enrollmentResult.error);
    if (!enrollmentResult.value) throw new Error("FORBIDDEN");

    return this._buildView(studentId, sheet);
  }

  /** Direct DB path — used as fallback when Valkey is unavailable. */
  private async _fetchSheetViewAsResult(studentId: number, sheetId: number): Promise<Result<StudentSheetView>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);

    const enrollmentResult = await this.enrollementRepo.findEnrollment(studentId, sheet.subject.id);
    if (!enrollmentResult.ok) return enrollmentResult;
    if (!enrollmentResult.value) return Err("Nemate pristup ovoj tabeli", StatusByCode[ErrorCode.FORBIDDEN]);

    return Ok(this._buildView(studentId, sheet));
  }

  private _buildView(studentId: number, sheet: ScoreSheet): StudentSheetView {
    sheet.columns.sort((a, b) => a.position - b.position);
    const studentRow = sheet.rows.find((r) => r.studentId === studentId) ?? null;
    const visibleColumns: SheetColumnView[] = sheet.columns
      .filter((c) => !c.isHidden)
      .map((c) => ({
        id: c.id, name: c.name, type: c.type, maxPoints: c.maxPoints, passThreshold: c.passThreshold,
        position: c.position, formula: c.formula,
      }));
    const computedCells = studentRow
      ? FormulaHelper.buildComputedCells(studentRow.cells, sheet.columns)
      : {};
    return {
      sheetId: sheet.id, sheetName: sheet.name, academicYear: sheet.academicYear,
      subjectName: sheet.subject.name, subjectCode: sheet.subject.code,
      columns: visibleColumns,
      row: studentRow ? {
        studentName: studentRow.studentName,
        indexNumber: studentRow.indexNumber,
        computedCells,
      } : null,
    };
  }
}
