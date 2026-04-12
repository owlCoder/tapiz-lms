import type { IScoreSheetService } from "../Domain/services/IScoreSheetService";
import type { IScoreSheetRepository, SubjectWithSheets } from "../Domain/repositories/IScoreSheetRepository";
import type { ISubjectAssistantRepository } from "../Domain/repositories/ISubjectAssistantRepository";
import type { ISubjectRepository } from "../Domain/repositories/ISubjectRepository";
import type { IAssistantRepository } from "../Domain/repositories/IAssistantRepository";
import type { ScoreSheet } from "../entities/ScoreSheet";
import type { ScoreColumn } from "../entities/ScoreColumn";
import type { ScoreRow } from "../entities/ScoreRow";
import type { ColumnType } from "../entities/ScoreColumn";
import { ErrorCode, StatusByCode } from "../core/ErrorCode";
import { Result, Err, Ok } from "../core/Result";
import { evalFormula } from "../helpers/scoresheetHelper";

// ── Typed response shapes (replace all previous `any` return types) ─────────

export interface SheetColumnView {
  id: number;
  name: string;
  type: ColumnType;
  maxPoints: number | null;
  position: number;
}

export interface SheetRowView {
  id: number;
  studentId: number | null;
  studentName: string | null;
  indexNumber: string | null;
  transferredFromYear: string | null;
  computedCells: Record<number, string>;
}

export interface SheetFullView {
  id: number;
  name: string;
  academicYear: string;
  subject: { id: number; name: string; code: string };
  columns: SheetColumnView[];
  rows: SheetRowView[];
}

export interface StudentSheetView {
  sheetId: number;
  sheetName: string;
  academicYear: string;
  subjectName: string;
  subjectCode: string;
  columns: SheetColumnView[];
  row: {
    studentName: string | null;
    indexNumber: string | null;
    computedCells: Record<number, string>;
  } | null;
}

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

  private buildComputedCells(
    cells: { column: { id: number }; value: string | null }[],
    columns: { id: number; type: ColumnType; formula: string | null }[],
  ): Record<number, string> {
    const cellMap: Record<number, string> = {};
    for (const cell of cells) cellMap[cell.column.id] = cell.value ?? "";

    const computed: Record<number, string> = {};
    for (const col of columns) {
      if (col.type !== "formula") computed[col.id] = cellMap[col.id] ?? "";
    }
    for (const col of columns) {
      if (col.type === "formula" && col.formula) {
        const numericVals: Record<string, number> = {};
        for (const c of columns) numericVals[String(c.id)] = parseFloat(computed[c.id] ?? "0") || 0;
        computed[col.id] = String(evalFormula(col.formula, numericVals));
      }
    }
    return computed;
  }

  // ── Student read-only ────────────────────────────────────────────────────

  async listSubjectsWithSheetsForStudent(studentId: number): Promise<Result<SubjectWithSheets[]>> {
    // Single JOIN query in the repository — no N+1
    return this.sheetRepo.listSubjectsWithSheetsByStudentId(studentId);
  }

  async getSheetForStudent(studentId: number, sheetId: number): Promise<Result<StudentSheetView>> {
    const sheetResult = await this.sheetRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);

    const enrollmentResult = await this.subjectRepo.findEnrollment(studentId, sheet.subject.id);
    if (!enrollmentResult.ok) return enrollmentResult;
    if (!enrollmentResult.value) return Err("Nemate pristup ovoj tabeli", StatusByCode[ErrorCode.FORBIDDEN]);

    sheet.columns.sort((a, b) => a.position - b.position);

    const studentRow = sheet.rows.find((r) => r.studentId === studentId) ?? null;

    const visibleColumns: SheetColumnView[] = sheet.columns
      .filter((c) => !c.isHidden)
      .map((c) => ({ id: c.id, name: c.name, type: c.type, maxPoints: c.maxPoints, position: c.position }));

    const computedCells = studentRow
      ? this.buildComputedCells(studentRow.cells, sheet.columns)
      : {};

    return Ok({
      sheetId: sheet.id,
      sheetName: sheet.name,
      academicYear: sheet.academicYear,
      subjectName: sheet.subject.name,
      subjectCode: sheet.subject.code,
      columns: visibleColumns,
      row: studentRow
        ? { studentName: studentRow.studentName, indexNumber: studentRow.indexNumber, computedCells }
        : null,
    });
  }

  // ── Assistant ────────────────────────────────────────────────────────────

  async listBySubject(assistantId: number, subjectId: number): Promise<Result<ScoreSheet[]>> {
    const subjectResult = await this.subjectRepo.findById(subjectId);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.checkAccess(assistantId, subjectId))) return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.sheetRepo.listBySubject(subjectId);
  }

  async getSheet(assistantId: number, sheetId: number): Promise<Result<SheetFullView>> {
    const sheetResult = await this.sheetRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.checkAccess(assistantId, sheet.subject.id))) return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);

    sheet.columns.sort((a, b) => a.position - b.position);
    sheet.rows.sort((a, b) => a.position - b.position);

    const rows: SheetRowView[] = sheet.rows.map((row) => ({
      id: row.id,
      studentId: row.studentId,
      studentName: row.studentName,
      indexNumber: row.indexNumber,
      transferredFromYear: row.transferredFromYear,
      computedCells: this.buildComputedCells(row.cells, sheet.columns),
    }));

    return Ok({
      id: sheet.id,
      name: sheet.name,
      academicYear: sheet.academicYear,
      subject: { id: sheet.subject.id, name: sheet.subject.name, code: sheet.subject.code },
      columns: sheet.columns.map((c) => ({ id: c.id, name: c.name, type: c.type, maxPoints: c.maxPoints, position: c.position })),
      rows,
    });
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
    const validTypes: ColumnType[] = ["text", "number", "formula"];
    const columnType: ColumnType = validTypes.includes(type as ColumnType) ? (type as ColumnType) : "number";
    return this.sheetRepo.addColumn({ name, type: columnType, maxPoints, formula, position: sheet.columns.length, sheet });
  }

  async updateColumn(
    assistantId: number,
    colId: number,
    updates: Partial<{ name: string; maxPoints: number | null; formula: string | null; isHidden: boolean }>,
  ): Promise<Result<void>> {
    const colResult = await this.sheetRepo.findColumnById(colId);
    if (!colResult.ok) return colResult;
    if (!colResult.value) return Err("Kolona nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.checkAccess(assistantId, colResult.value.sheet.subject.id))) return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.sheetRepo.updateColumn(colId, updates);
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
    return this.sheetRepo.addRow({ sheet, studentId, studentName, indexNumber, position: sheet.rows.length });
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

    const existingIds = new Set(sheet.rows.map((r) => r.studentId).filter((id): id is number => id !== null));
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

    if (!(await this.checkAccess(assistantId, src.subject.id))) return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);
    if (!(await this.checkAccess(assistantId, tgt.subject.id))) return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);

    let transferred = 0;
    for (const srcRow of src.rows) {
      if (!srcRow.studentId) continue;
      const tgtRow = tgt.rows.find((r) => r.studentId === srcRow.studentId);
      if (!tgtRow) continue;
      for (const { sourceColId, targetColId } of columnMapping) {
        const srcCell = srcRow.cells.find((c) => c.column.id === sourceColId);
        if (!srcCell?.value) continue;
        await this.sheetRepo.upsertCell(tgtRow.id, targetColId, srcCell.value);
        transferred++;
      }
      await this.sheetRepo.updateRow(tgtRow.id, { transferredFromYear: src.academicYear });
    }
    return Ok({ transferred });
  }
}
