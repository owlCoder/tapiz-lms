import { MessageCode } from "../../../shared/errorCode";
import { Ok, Result, ErrCode } from "../../../shared/result";
import { IAccessHelper } from "../../../Domain/services/scoresheet/access_helper/IAccessHelper";
import { SheetFullView, SheetRowView } from "../../../Domain/dto/scoresheet/ScoreSheetViewDto";
import { ScoreSheet } from "../../../Domain/models/ScoreSheet";
import { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import { IScoreSheetBaseRepository } from "../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { ISheetService } from "../../../Domain/services/scoresheet/ISheetService";
import { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import { FormulaHelper } from "../../../Domain/utils/formulaHelper";
import { IScoreCellRepository } from "../../../Domain/repositories/scoresheet/IScoreCellRepository";

export class SheetService implements ISheetService {
  constructor(
    private sheetBaseRepo: IScoreSheetBaseRepository,
    private subjectRepo: ISubjectBaseRepository,
    private assistantRepo: IAssistantRepository,
    private accessHelper: IAccessHelper,
    private cellRepo: IScoreCellRepository,
  ) {}

  async listBySubject(assistantId: number, subjectId: number): Promise<Result<ScoreSheet[]>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, subjectId)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    return this.sheetBaseRepo.listBySubject(subjectId);
  }

  async getSheet(assistantId: number, sheetId: number): Promise<Result<SheetFullView>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, sheet.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);

    sheet.columns.sort((a, b) => a.position - b.position);
    sheet.rows.sort((a, b) => a.position - b.position);

    const rows: SheetRowView[] = sheet.rows.map(row => ({
      id: row.id, position: row.position, studentId: row.studentId,
      studentName: row.studentName, indexNumber: row.indexNumber,
      transferredFromYear: row.transferredFromYear,
      computedCells: FormulaHelper.buildComputedCells(row.cells, sheet.columns),
    }));

    return Ok({
      id: sheet.id, name: sheet.name, academicYear: sheet.academicYear, isLocked: sheet.isLocked ?? false,
      subject: { id: sheet.subject.id, name: sheet.subject.name, code: sheet.subject.code },
      columns: sheet.columns.map(c => ({
        id: c.id, name: c.name, type: c.type, maxPoints: c.maxPoints, passThreshold: c.passThreshold,
        position: c.position, formula: c.formula, isHidden: c.isHidden,
        studentVisible: c.studentVisible ?? true,
        releaseAt: c.releaseAt ? new Date(c.releaseAt).toISOString() : null,
      })),
      rows,
    });
  }

  async createSheet(assistantId: number, subjectId: number, name: string, academicYear: string): Promise<Result<ScoreSheet>> {
    const [subjectResult, assistantResult] = await Promise.all([
      this.subjectRepo.findById(subjectId),
      this.assistantRepo.findById(assistantId),
    ]);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, subjectId)))
      return ErrCode(MessageCode.ACCESS_DENIED);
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
    if (!fullResult.value) return ErrCode(MessageCode.INTERNAL_ERROR);
    return Ok(fullResult.value);
  }

  async deleteSheet(assistantId: number, sheetId: number): Promise<Result<void>> {
    const sheetResult = await this.sheetBaseRepo.getSheetHeader(sheetId);
    if (!sheetResult.ok) return sheetResult;
    if (!sheetResult.value) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, sheetResult.value.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    // Deleting takes every point and the whole version history with it, so a lock must cover it too.
    if (sheetResult.value.isLocked) return ErrCode(MessageCode.SHEET_LOCKED);
    const points = await this.cellRepo.hasValues({ sheetId });
    if (!points.ok) return points;
    if (points.value) return ErrCode(MessageCode.POINTS_RETAINED);
    return this.sheetBaseRepo.deleteSheet(sheetId);
  }

  async renameSheet(assistantId: number, sheetId: number, name: string): Promise<Result<void>> {
    const sheetResult = await this.sheetBaseRepo.getSheetHeader(sheetId);
    if (!sheetResult.ok) return sheetResult;
    if (!sheetResult.value) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, sheetResult.value.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    return this.sheetBaseRepo.renameSheet(sheetId, name);
  }

  async lockSheet(assistantId: number, sheetId: number): Promise<Result<void>> {
    const sheetResult = await this.sheetBaseRepo.getSheetHeader(sheetId);
    if (!sheetResult.ok) return sheetResult;
    if (!sheetResult.value) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, sheetResult.value.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    return this.sheetBaseRepo.setLocked(sheetId, true);
  }

  async unlockSheet(assistantId: number, sheetId: number): Promise<Result<void>> {
    const sheetResult = await this.sheetBaseRepo.getSheetHeader(sheetId);
    if (!sheetResult.ok) return sheetResult;
    if (!sheetResult.value) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, sheetResult.value.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    return this.sheetBaseRepo.setLocked(sheetId, false);
  }

}