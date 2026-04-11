import type { IScoreSheetService } from "../Domain/services/IScoreSheetService";
import type { IScoreSheetRepository } from "../Domain/repositories/IScoreSheetRepository";
import type { ISubjectAssistantRepository } from "../Domain/repositories/ISubjectAssistantRepository";
import type { ISubjectRepository } from "../Domain/repositories/ISubjectRepository";
import type { IAssistantRepository } from "../Domain/repositories/IAssistantRepository";
import type { ScoreSheet } from "../entities/ScoreSheet";
import type { ScoreColumn } from "../entities/ScoreColumn";
import type { ScoreRow } from "../entities/ScoreRow";
import { ErrorCode, StatusByCode } from "../core/ErrorCode";
import { Result, Err, Ok } from "../core/Result";
import { evalFormula } from "../helpers/scoresheetHelper";

export class ScoreSheetService implements IScoreSheetService {
  constructor(
    private readonly sheetRepo: IScoreSheetRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantRepository,
    private readonly subjectRepo: ISubjectRepository,
    private readonly assistantRepo: IAssistantRepository,
  ) {}

  private async checkAccess(assistantId: number, subjectId: number): Promise<boolean> {
    const result = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    return result.ok && result.value;
  }

  // ── Student read-only ────────────────────────────────────────────────────

  async listSubjectsWithSheetsForStudent(studentId: number): Promise<Result<any[]>> {
    const subjectsResult = await this.subjectRepo.findStudentSubjects(studentId);
    if (!subjectsResult.ok) return subjectsResult;

    const results = await Promise.all(
      subjectsResult.value.map(async (subject) => {
        const sheetsResult = await this.sheetRepo.listBySubject(subject.id);
        const sheets = sheetsResult.ok ? sheetsResult.value : [];
        return { subject, sheets };
      }),
    );

    // Only return subjects that actually have sheets
    return Ok(results.filter((r) => r.sheets.length > 0));
  }

  async getSheetForStudent(studentId: number, sheetId: number): Promise<Result<any>> {
    const sheetResult = await this.sheetRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);

    // Verify the student is enrolled in the subject this sheet belongs to
    const enrollmentResult = await this.subjectRepo.findEnrollment(studentId, sheet.subject.id);
    if (!enrollmentResult.ok) return enrollmentResult;
    if (!enrollmentResult.value) return Err("Nemate pristup ovoj tabeli", StatusByCode[ErrorCode.FORBIDDEN]);

    sheet.columns.sort((a, b) => a.position - b.position);

    // Find the row that belongs to this student (matched by studentId)
    const studentRow = sheet.rows.find((r) => r.studentId === studentId) ?? null;

    // Build visible (non-hidden) columns
    const visibleColumns = sheet.columns
      .filter((c) => !c.isHidden)
      .map((c) => ({
        id: c.id,
        name: c.name,
        type: c.type,
        maxPoints: c.maxPoints,
        position: c.position,
      }));

    let computedCells: Record<number, string> = {};
    if (studentRow) {
      const cellMap: Record<number, string | null> = {};
      for (const cell of studentRow.cells) cellMap[cell.column.id] = cell.value;

      for (const col of sheet.columns) {
        if (col.type !== "formula") computedCells[col.id] = cellMap[col.id] ?? "";
      }
      for (const col of sheet.columns) {
        if (col.type === "formula" && col.formula) {
          const numericVals: Record<string, number> = {};
          for (const c of sheet.columns) numericVals[String(c.id)] = parseFloat(computedCells[c.id] ?? "0") || 0;
          computedCells[col.id] = String(evalFormula(col.formula, numericVals));
        }
      }
    }

    return Ok({
      sheetId: sheet.id,
      sheetName: sheet.name,
      academicYear: sheet.academicYear,
      subjectName: sheet.subject.name,
      subjectCode: sheet.subject.code,
      columns: visibleColumns,
      row: studentRow
        ? {
            studentName: studentRow.studentName,
            indexNumber: studentRow.indexNumber,
            computedCells,
          }
        : null,
    });
  }

  async listBySubject(assistantId: number, subjectId: number): Promise<Result<ScoreSheet[]>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.checkAccess(assistantId, subjectId))) return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.sheetRepo.listBySubject(subjectId);
  }

  async getSheet(assistantId: number, sheetId: number): Promise<Result<any>> {
    const sheetResult = await this.sheetRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.checkAccess(assistantId, sheet.subject.id))) return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);

    sheet.columns.sort((a, b) => a.position - b.position);
    sheet.rows.sort((a, b) => a.position - b.position);

    const rows = sheet.rows.map((row) => {
      const cellMap: Record<number, string | null> = {};
      for (const cell of row.cells) cellMap[cell.column.id] = cell.value;
      const computedCells: Record<number, string> = {};
      for (const col of sheet.columns) {
        if (col.type !== "formula") computedCells[col.id] = cellMap[col.id] ?? "";
      }
      for (const col of sheet.columns) {
        if (col.type === "formula" && col.formula) {
          const numericVals: Record<string, number> = {};
          for (const c of sheet.columns) numericVals[String(c.id)] = parseFloat(computedCells[c.id] ?? "0") || 0;
          computedCells[col.id] = String(evalFormula(col.formula, numericVals));
        }
      }
      return { ...row, computedCells };
    });

    return Ok({ ...sheet, rows });
  }

  async createSheet(assistantId: number, subjectId: number, name: string, academicYear: string): Promise<Result<ScoreSheet>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.checkAccess(assistantId, subjectId))) return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    const assistantResult = await this.assistantRepo.findById(assistantId);
    if (!assistantResult.ok) return assistantResult;
    return this.sheetRepo.createSheet({ name, academicYear, subject: subjectResult.value, assistant: assistantResult.value, isActive: true });
  }

  async deleteSheet(assistantId: number, sheetId: number): Promise<Result<void>> {
    const sheetResult = await this.sheetRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    if (!sheetResult.value) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.checkAccess(assistantId, sheetResult.value.subject.id))) return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.sheetRepo.deleteSheet(sheetId);
  }

  async renameSheet(assistantId: number, sheetId: number, name: string): Promise<Result<void>> {
    const sheetResult = await this.sheetRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    if (!sheetResult.value) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.checkAccess(assistantId, sheetResult.value.subject.id))) return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.sheetRepo.renameSheet(sheetId, name);
  }

  async addColumn(assistantId: number, sheetId: number, name: string, type: string, maxPoints: number | null, formula: string | null): Promise<Result<ScoreColumn>> {
    const sheetResult = await this.sheetRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.checkAccess(assistantId, sheet.subject.id))) return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    const position = sheet.columns.length;
    return this.sheetRepo.addColumn({ name, type: type as any, maxPoints, formula, position, sheet });
  }

  async updateColumn(assistantId: number, colId: number, updates: Partial<{ name: string; maxPoints: number | null; formula: string | null; isHidden: boolean }>): Promise<Result<void>> {
    const colResult = await this.sheetRepo.findColumnById(colId);
    if (!colResult.ok) return colResult;
    if (!colResult.value) return Err("Kolona nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.checkAccess(assistantId, colResult.value.sheet.subject.id))) return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.sheetRepo.updateColumn(colId, updates as any);
  }

  async reorderColumns(assistantId: number, sheetId: number, orderedIds: number[]): Promise<Result<void>> {
    const sheetResult = await this.sheetRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    if (!sheetResult.value) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.checkAccess(assistantId, sheetResult.value.subject.id))) return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.sheetRepo.reorderColumns(orderedIds);
  }

  async deleteColumn(assistantId: number, colId: number): Promise<Result<void>> {
    const colResult = await this.sheetRepo.findColumnById(colId);
    if (!colResult.ok) return colResult;
    if (!colResult.value) return Err("Kolona nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.checkAccess(assistantId, colResult.value.sheet.subject.id))) return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.sheetRepo.deleteColumn(colId);
  }

  async addRow(assistantId: number, sheetId: number, studentId: number | null, studentName: string | null, indexNumber: string | null): Promise<Result<ScoreRow>> {
    const sheetResult = await this.sheetRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.checkAccess(assistantId, sheet.subject.id))) return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    const position = sheet.rows.length;
    return this.sheetRepo.addRow({ sheet, studentId, studentName, indexNumber, position });
  }

  async deleteRow(assistantId: number, rowId: number): Promise<Result<void>> {
    const rowResult = await this.sheetRepo.findRowById(rowId);
    if (!rowResult.ok) return rowResult;
    if (!rowResult.value) return Err("Red nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.checkAccess(assistantId, rowResult.value.sheet.subject.id))) return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.sheetRepo.deleteRow(rowId);
  }

  async setCellValue(assistantId: number, rowId: number, columnId: number, value: string): Promise<Result<void>> {
    const rowResult = await this.sheetRepo.findRowById(rowId);
    if (!rowResult.ok) return rowResult;
    if (!rowResult.value) return Err("Red nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.checkAccess(assistantId, rowResult.value.sheet.subject.id))) return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.sheetRepo.upsertCell(rowId, columnId, value);
  }

  async importStudents(assistantId: number, sheetId: number): Promise<Result<{ added: number }>> {
    const sheetResult = await this.sheetRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.checkAccess(assistantId, sheet.subject.id))) return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);

    const enrolledResult = await this.sheetRepo.findEnrolledStudents(sheet.subject.id);
    if (!enrolledResult.ok) return enrolledResult;

    const existingIds = new Set(sheet.rows.map((r) => r.studentId).filter(Boolean));
    let added = 0;

    for (const s of enrolledResult.value) {
      if (existingIds.has(s.id)) continue;
      await this.sheetRepo.addRow({
        sheet,
        studentId: s.id,
        studentName: `${s.lastName} ${s.firstName}`,
        indexNumber: `${s.smer} ${s.indexNumber}/${s.enrollmentYear}`,
        position: sheet.rows.length + added,
      });
      added++;
    }

    return Ok({ added });
  }

  async transferPoints(
    assistantId: number,
    sourceSheetId: number,
    targetSheetId: number,
    columnMapping: { sourceColId: number; targetColId: number }[],
  ): Promise<Result<{ transferred: number }>> {
    const srcResult = await this.sheetRepo.getSheetFull(sourceSheetId);
    const tgtResult = await this.sheetRepo.getSheetFull(targetSheetId);
    if (!srcResult.ok) return srcResult;
    if (!tgtResult.ok) return tgtResult;
    const src = srcResult.value;
    const tgt = tgtResult.value;
    if (!src || !tgt) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);

    const srcAccess = await this.checkAccess(assistantId, src.subject.id);
    const tgtAccess = await this.checkAccess(assistantId, tgt.subject.id);
    if (!srcAccess || !tgtAccess) return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);

    let transferred = 0;
    for (const srcRow of src.rows) {
      if (!srcRow.studentId) continue;
      const tgtRow = tgt.rows.find((r) => r.studentId === srcRow.studentId);
      if (!tgtRow) continue;
      for (const { sourceColId, targetColId } of columnMapping) {
        const srcCell = srcRow.cells.find((c) => c.column.id === sourceColId);
        if (!srcCell || !srcCell.value) continue;
        await this.sheetRepo.upsertCell(tgtRow.id, targetColId, srcCell.value);
        transferred++;
      }
      // update transferredFromYear
      await this.sheetRepo.updateRow(tgtRow.id, { transferredFromYear: src.academicYear });
    }

    return Ok({ transferred });
  }
}
