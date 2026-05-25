import { StatusByCode, ErrorCode } from "../../../shared/errorCode";
import { Err, Ok, Result } from "../../../shared/result";
import { StudentSheetView, SheetColumnView } from "../../../Domain/dto/scoresheet/ScoreSheetViewDto";
import { SubjectWithSheets } from "../../../Domain/dto/scoresheet/SubjectWithSheets";
import { IScoreSheetBaseRepository } from "../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { IStudentSheetQueryRepository } from "../../../Domain/repositories/scoresheet/shared/IStudentSheetQueryRepository";
import { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import { ISubjectEnrollmentRepository } from "../../../Domain/repositories/subject/ISubjectEnrollmentRepository";
import { IStudentSheetQueryService } from "../../../Domain/services/scoresheet/IStudentSheetQueryService";
import { getOrSet, invalidate } from "../../../Infrastructure/cache/cacheHelper";
import { FormulaHelper } from "../../../Domain/utils/formulaHelper";
import { cacheKey } from "../../../shared/cacheKey";

const SHEET_TTL = 30; // seconds

export class StudentSheetQueryService implements IStudentSheetQueryService {
  constructor(
    private studentSheetQueryRepo: IStudentSheetQueryRepository,
    private sheetBaseRepo: IScoreSheetBaseRepository,
    private subjectRepo: ISubjectBaseRepository,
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
    } catch (err: any) {
      if (err?.message === "NOT_FOUND")
        return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
      if (err?.message === "FORBIDDEN")
        return Err("Nemate pristup ovoj tabeli", StatusByCode[ErrorCode.FORBIDDEN]);
      // Valkey down — fall back directly to DB
      return this._fetchSheetViewAsResult(studentId, sheetId);
    }
  }

  /** Called by CellService after a cell write to bust this student's cached view. */
  async invalidateSheetCache(studentId: number, sheetId: number): Promise<void> {
    await invalidate(cacheKey("sheet", sheetId, "student", studentId));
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

  private _buildView(studentId: number, sheet: any): StudentSheetView {
    sheet.columns.sort((a: any, b: any) => a.position - b.position);
    const studentRow = sheet.rows.find((r: any) => r.studentId === studentId) ?? null;
    const visibleColumns: SheetColumnView[] = sheet.columns
      .filter((c: any) => !c.isHidden)
      .map((c: any) => ({
        id: c.id, name: c.name, type: c.type, maxPoints: c.maxPoints,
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
