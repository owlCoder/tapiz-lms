import { StatusByCode, ErrorCode } from "../../../core/ErrorCode";
import { Err, Ok, Result } from "../../../core/Result";
import { StudentSheetView, SheetColumnView } from "../../../Domain/dto/scoresheet/ScoreSheetViewDto";
import { SubjectWithSheets } from "../../../Domain/dto/scoresheet/SubjectWithSheets";
import { ISubjectRepository } from "../../../Domain/repositories/ISubjectRepository";
import { IScoreSheetBaseRepository } from "../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { IStudentSheetQueryRepository } from "../../../Domain/repositories/scoresheet/shared/IStudentSheetQueryRepository";
import { IStudentSheetQueryService } from "../../../Domain/services/scoresheet/IStudentSheetQueryService";
import { FormulaHelper } from "../../../helpers/scoresheet/FormulaHelper";

export class StudentSheetQueryService implements IStudentSheetQueryService {
  constructor(
    private studentSheetQueryRepo: IStudentSheetQueryRepository,
    private sheetBaseRepo: IScoreSheetBaseRepository,
    private subjectRepo: ISubjectRepository,
  ) {}

  async listSubjectsWithSheetsForStudent(studentId: number): Promise<Result<SubjectWithSheets[]>> {
    return this.studentSheetQueryRepo.listSubjectsWithSheetsByStudentId(studentId);
  }

  async getSheetForStudent(studentId: number, sheetId: number): Promise<Result<StudentSheetView>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);

    const enrollmentResult = await this.subjectRepo.findEnrollment(studentId, sheet.subject.id);
    if (!enrollmentResult.ok) return enrollmentResult;
    if (!enrollmentResult.value) return Err("Nemate pristup ovoj tabeli", StatusByCode[ErrorCode.FORBIDDEN]);

    sheet.columns.sort((a, b) => a.position - b.position);
    const studentRow = sheet.rows.find(r => r.studentId === studentId) ?? null;
    const visibleColumns: SheetColumnView[] = sheet.columns
      .filter(c => !c.isHidden)
      .map(c => ({
        id: c.id, name: c.name, type: c.type, maxPoints: c.maxPoints,
        position: c.position, formula: c.formula,
      }));
    const computedCells = studentRow ? FormulaHelper.buildComputedCells(studentRow.cells, sheet.columns) : {};

    return Ok({
      sheetId: sheet.id, sheetName: sheet.name, academicYear: sheet.academicYear,
      subjectName: sheet.subject.name, subjectCode: sheet.subject.code,
      columns: visibleColumns,
      row: studentRow ? {
        studentName: studentRow.studentName,
        indexNumber: studentRow.indexNumber,
        computedCells,
      } : null,
    });
  }
}