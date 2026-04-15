import { StatusByCode, ErrorCode } from "../../../core/ErrorCode";
import { Err, Ok, Result } from "../../../core/Result";
import { IAccessHelper } from "../../../Domain/services/scoresheet/access_helper/IAccessHelper";
import { SheetFullView, SheetRowView } from "../../../Domain/dto/scoresheet/ScoreSheetViewDto";
import { ScoreSheet } from "../../../Domain/models/ScoreSheet";
import { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import { IScoreSheetBaseRepository } from "../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { FormulaHelper } from "../../../helpers/scoresheet/FormulaHelper";
import { ISheetService } from "../../../Domain/services/scoresheet/ISheetService";
import { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";

export class SheetService implements ISheetService {
  constructor(
    private sheetBaseRepo: IScoreSheetBaseRepository,
    private subjectRepo: ISubjectBaseRepository,
    private assistantRepo: IAssistantRepository,
    private accessHelper: IAccessHelper,
  ) {}

  async listBySubject(assistantId: number, subjectId: number): Promise<Result<ScoreSheet[]>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.accessHelper.checkAccess(assistantId, subjectId)))
      return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.sheetBaseRepo.listBySubject(subjectId);
  }

  async getSheet(assistantId: number, sheetId: number): Promise<Result<SheetFullView>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.accessHelper.checkAccess(assistantId, sheet.subject.id)))
      return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);

    sheet.columns.sort((a, b) => a.position - b.position);
    sheet.rows.sort((a, b) => a.position - b.position);

    const rows: SheetRowView[] = sheet.rows.map(row => ({
      id: row.id, position: row.position, studentId: row.studentId,
      studentName: row.studentName, indexNumber: row.indexNumber,
      transferredFromYear: row.transferredFromYear,
      computedCells: FormulaHelper.buildComputedCells(row.cells, sheet.columns),
    }));

    return Ok({
      id: sheet.id, name: sheet.name, academicYear: sheet.academicYear,
      subject: { id: sheet.subject.id, name: sheet.subject.name, code: sheet.subject.code },
      columns: sheet.columns.map(c => ({
        id: c.id, name: c.name, type: c.type, maxPoints: c.maxPoints,
        position: c.position, formula: c.formula,
      })),
      rows,
    });
  }

  async createSheet(assistantId: number, subjectId: number, name: string, academicYear: string): Promise<Result<ScoreSheet>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.accessHelper.checkAccess(assistantId, subjectId)))
      return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    const assistantResult = await this.assistantRepo.findById(assistantId);
    if (!assistantResult.ok) return assistantResult;
    const saveResult = await this.sheetBaseRepo.createSheet({
      name, academicYear,
      subject: subjectResult.value,
      assistant: assistantResult.value,
      isActive: true,
    });
    if (!saveResult.ok) return saveResult;
    const fullResult = await this.sheetBaseRepo.getSheetFull(saveResult.value.id);
    if (!fullResult.ok) return fullResult;
    if (!fullResult.value) return Err("Greška pri učitavanju tabele", StatusByCode[ErrorCode.INTERNAL]);
    return Ok(fullResult.value);
  }

  async deleteSheet(assistantId: number, sheetId: number): Promise<Result<void>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    if (!sheetResult.value) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.accessHelper.checkAccess(assistantId, sheetResult.value.subject.id)))
      return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.sheetBaseRepo.deleteSheet(sheetId);
  }

  async renameSheet(assistantId: number, sheetId: number, name: string): Promise<Result<void>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    if (!sheetResult.value) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.accessHelper.checkAccess(assistantId, sheetResult.value.subject.id)))
      return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.sheetBaseRepo.renameSheet(sheetId, name);
  }
}