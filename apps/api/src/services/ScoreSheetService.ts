import { AppDataSource } from "../config/database";
import { ScoreSheet } from "../entities/ScoreSheet";
import { ScoreColumn } from "../entities/ScoreColumn";
import { ScoreRow } from "../entities/ScoreRow";
import { ScoreCell } from "../entities/ScoreCell";
import { Subject } from "../entities/Subject";
import { Assistant } from "../entities/Assistant";
import { SubjectAssistant } from "../entities/SubjectAssistant";
import { Result, Ok, Err } from "../core/Result";

function evalFormula(formula: string, colValues: Record<string, number>): number {
  let expr = formula;
  for (const [key, val] of Object.entries(colValues)) {
    expr = expr.replace(new RegExp(`\\bcol${key}\\b`, "g"), String(val));
  }
  expr = expr.replace(/SUM\(([^)]+)\)/gi, (_m, inner) => {
    const parts = inner.split(",").map((s: string) => {
      const k = s.trim().replace("col", "");
      return colValues[k] ?? 0;
    });
    return String(parts.reduce((a: number, b: number) => a + b, 0));
  });
  try {
    if (/^[\d\s+\-*/().]+$/.test(expr)) {
      // eslint-disable-next-line no-new-func
      return Number(new Function(`return ${expr}`)());
    }
  } catch { /* ignore */ }
  return 0;
}

export class ScoreSheetService {
  private get sheetRepo()  { return AppDataSource.getRepository(ScoreSheet); }
  private get colRepo()    { return AppDataSource.getRepository(ScoreColumn); }
  private get rowRepo()    { return AppDataSource.getRepository(ScoreRow); }
  private get cellRepo()   { return AppDataSource.getRepository(ScoreCell); }
  private get subjectRepo(){ return AppDataSource.getRepository(Subject); }
  private get assistantRepo(){ return AppDataSource.getRepository(Assistant); }
  private get subjectAssistantRepo(){ return AppDataSource.getRepository(SubjectAssistant); }

  /** Check if assistant has access to a subject (owner OR co-assistant) */
  private async hasSubjectAccess(assistantId: number, subjectId: number): Promise<boolean> {
    const ownerCount = await this.subjectRepo.count({
      where: { id: subjectId, assistant: { id: assistantId } },
    });
    if (ownerCount > 0) return true;
    const coCount = await this.subjectAssistantRepo.count({
      where: { subject: { id: subjectId }, assistant: { id: assistantId } },
    });
    return coCount > 0;
  }

  // ── List all sheets for a subject ──────────────────────────────────────────
  async listBySubject(assistantId: number, subjectId: number): Promise<Result<ScoreSheet[]>> {
    try {
      const subject = await this.subjectRepo.findOne({ where: { id: subjectId }, relations: ["assistant"] });
      if (!subject) return Err("Predmet nije pronađen", 404);
      const hasAccess = await this.hasSubjectAccess(assistantId, subjectId);
      if (!hasAccess) return Err("Nemate pristup", 403);
      const sheets = await this.sheetRepo.find({
        where: { subject: { id: subjectId } },
        order: { createdAt: "DESC" },
        relations: ["columns"],
      });
      return Ok(sheets);
    } catch { return Err("Greška pri učitavanju", 500); }
  }

  // ── Get full sheet with rows+cells ─────────────────────────────────────────
  async getSheet(assistantId: number, sheetId: number): Promise<Result<any>> {
    try {
      const sheet = await this.sheetRepo.findOne({
        where: { id: sheetId },
        relations: ["subject", "subject.assistant", "columns", "rows", "rows.cells", "rows.cells.column"],
      });
      if (!sheet) return Err("Tabela nije pronađena", 404);
      const hasAccess = await this.hasSubjectAccess(assistantId, sheet.subject.id);
      if (!hasAccess) return Err("Nemate pristup", 403);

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
            for (const c of sheet.columns) {
              numericVals[String(c.id)] = parseFloat(computedCells[c.id] ?? "0") || 0;
            }
            computedCells[col.id] = String(evalFormula(col.formula, numericVals));
          }
        }
        return { ...row, computedCells };
      });
      return Ok({ ...sheet, rows });
    } catch (e) { console.error(e); return Err("Greška pri učitavanju tabele", 500); }
  }

  // ── Create sheet ───────────────────────────────────────────────────────────
  async createSheet(assistantId: number, subjectId: number, name: string, academicYear: string): Promise<Result<ScoreSheet>> {
    try {
      const subject = await this.subjectRepo.findOne({ where: { id: subjectId }, relations: ["assistant"] });
      if (!subject) return Err("Predmet nije pronađen", 404);
      const hasAccess = await this.hasSubjectAccess(assistantId, subjectId);
      if (!hasAccess) return Err("Nemate pristup", 403);
      const assistant = await this.assistantRepo.findOne({ where: { id: assistantId } });
      if (!assistant) return Err("Asistent nije pronađen", 404);
      const sheet = this.sheetRepo.create({ name, academicYear, subject, assistant, isActive: true });
      return Ok(await this.sheetRepo.save(sheet));
    } catch { return Err("Greška pri kreiranju tabele", 500); }
  }

  // ── Delete sheet ───────────────────────────────────────────────────────────
  async deleteSheet(assistantId: number, sheetId: number): Promise<Result<void>> {
    try {
      const sheet = await this.sheetRepo.findOne({ where: { id: sheetId }, relations: ["subject"] });
      if (!sheet) return Err("Tabela nije pronađena", 404);
      const hasAccess = await this.hasSubjectAccess(assistantId, sheet.subject.id);
      if (!hasAccess) return Err("Nemate pristup", 403);
      await this.sheetRepo.delete(sheetId);
      return Ok(undefined);
    } catch { return Err("Greška pri brisanju", 500); }
  }

  // ── Rename sheet ───────────────────────────────────────────────────────────
  async renameSheet(assistantId: number, sheetId: number, name: string): Promise<Result<void>> {
    try {
      const sheet = await this.sheetRepo.findOne({ where: { id: sheetId }, relations: ["subject"] });
      if (!sheet) return Err("Tabela nije pronađena", 404);
      const hasAccess = await this.hasSubjectAccess(assistantId, sheet.subject.id);
      if (!hasAccess) return Err("Nemate pristup", 403);
      await this.sheetRepo.update(sheetId, { name });
      return Ok(undefined);
    } catch { return Err("Greška pri preimenovanju", 500); }
  }

  // ── Add column ─────────────────────────────────────────────────────────────
  async addColumn(assistantId: number, sheetId: number, name: string, type: string, maxPoints: number | null, formula: string | null): Promise<Result<ScoreColumn>> {
    try {
      const sheet = await this.sheetRepo.findOne({ where: { id: sheetId }, relations: ["subject", "columns"] });
      if (!sheet) return Err("Tabela nije pronađena", 404);
      const hasAccess = await this.hasSubjectAccess(assistantId, sheet.subject.id);
      if (!hasAccess) return Err("Nemate pristup", 403);
      const position = sheet.columns.length;
      const col = this.colRepo.create({ name, type: type as any, maxPoints, formula, position, sheet });
      return Ok(await this.colRepo.save(col));
    } catch { return Err("Greška pri dodavanju kolone", 500); }
  }

  // ── Update column ──────────────────────────────────────────────────────────
  async updateColumn(assistantId: number, colId: number, updates: Partial<{ name: string; maxPoints: number | null; formula: string | null; isHidden: boolean }>): Promise<Result<void>> {
    try {
      const col = await this.colRepo.findOne({ where: { id: colId }, relations: ["sheet", "sheet.subject"] });
      if (!col) return Err("Kolona nije pronađena", 404);
      const hasAccess = await this.hasSubjectAccess(assistantId, col.sheet.subject.id);
      if (!hasAccess) return Err("Nemate pristup", 403);
      await this.colRepo.update(colId, updates);
      return Ok(undefined);
    } catch { return Err("Greška pri ažuriranju kolone", 500); }
  }

  // ── Reorder columns ────────────────────────────────────────────────────────
  async reorderColumns(assistantId: number, sheetId: number, orderedIds: number[]): Promise<Result<void>> {
    try {
      const sheet = await this.sheetRepo.findOne({ where: { id: sheetId }, relations: ["subject"] });
      if (!sheet) return Err("Tabela nije pronađena", 404);
      const hasAccess = await this.hasSubjectAccess(assistantId, sheet.subject.id);
      if (!hasAccess) return Err("Nemate pristup", 403);
      await Promise.all(orderedIds.map((id, position) => this.colRepo.update(id, { position })));
      return Ok(undefined);
    } catch { return Err("Greška pri preuređivanju kolona", 500); }
  }

  // ── Delete column ──────────────────────────────────────────────────────────
  async deleteColumn(assistantId: number, colId: number): Promise<Result<void>> {
    try {
      const col = await this.colRepo.findOne({ where: { id: colId }, relations: ["sheet", "sheet.subject"] });
      if (!col) return Err("Kolona nije pronađena", 404);
      const hasAccess = await this.hasSubjectAccess(assistantId, col.sheet.subject.id);
      if (!hasAccess) return Err("Nemate pristup", 403);
      await this.colRepo.delete(colId);
      return Ok(undefined);
    } catch { return Err("Greška pri brisanju kolone", 500); }
  }

  // ── Add row ────────────────────────────────────────────────────────────────
  async addRow(assistantId: number, sheetId: number, studentId: number | null, studentName: string | null, indexNumber: string | null): Promise<Result<ScoreRow>> {
    try {
      const sheet = await this.sheetRepo.findOne({ where: { id: sheetId }, relations: ["subject", "rows"] });
      if (!sheet) return Err("Tabela nije pronađena", 404);
      const hasAccess = await this.hasSubjectAccess(assistantId, sheet.subject.id);
      if (!hasAccess) return Err("Nemate pristup", 403);
      const position = sheet.rows.length;
      const row = this.rowRepo.create({ sheet, studentId, studentName, indexNumber, position });
      return Ok(await this.rowRepo.save(row));
    } catch { return Err("Greška pri dodavanju reda", 500); }
  }

  // ── Delete row ─────────────────────────────────────────────────────────────
  async deleteRow(assistantId: number, rowId: number): Promise<Result<void>> {
    try {
      const row = await this.rowRepo.findOne({ where: { id: rowId }, relations: ["sheet", "sheet.subject"] });
      if (!row) return Err("Red nije pronađen", 404);
      const hasAccess = await this.hasSubjectAccess(assistantId, row.sheet.subject.id);
      if (!hasAccess) return Err("Nemate pristup", 403);
      await this.rowRepo.delete(rowId);
      return Ok(undefined);
    } catch { return Err("Greška pri brisanju reda", 500); }
  }

  // ── Upsert cell value ──────────────────────────────────────────────────────
  async setCellValue(assistantId: number, rowId: number, columnId: number, value: string): Promise<Result<void>> {
    try {
      const row = await this.rowRepo.findOne({ where: { id: rowId }, relations: ["sheet", "sheet.subject"] });
      if (!row) return Err("Red nije pronađen", 404);
      const hasAccess = await this.hasSubjectAccess(assistantId, row.sheet.subject.id);
      if (!hasAccess) return Err("Nemate pristup", 403);
      const existing = await this.cellRepo.findOne({ where: { row: { id: rowId }, column: { id: columnId } } });
      if (existing) {
        await this.cellRepo.update(existing.id, { value });
      } else {
        const col = await this.colRepo.findOne({ where: { id: columnId } });
        if (!col) return Err("Kolona nije pronađena", 404);
        await this.cellRepo.save(this.cellRepo.create({ row, column: col, value }));
      }
      return Ok(undefined);
    } catch { return Err("Greška pri čuvanju vrednosti", 500); }
  }

  // ── Bulk import rows from enrolled students ────────────────────────────────
  async importStudents(assistantId: number, sheetId: number): Promise<Result<{ added: number }>> {
    try {
      const sheet = await this.sheetRepo.findOne({ where: { id: sheetId }, relations: ["subject", "rows"] });
      if (!sheet) return Err("Tabela nije pronađena", 404);
      const hasAccess = await this.hasSubjectAccess(assistantId, sheet.subject.id);
      if (!hasAccess) return Err("Nemate pristup", 403);
      const existingIds = new Set(sheet.rows.map((r) => r.studentId).filter(Boolean));
      const enrolled = await AppDataSource.query(
        `SELECT s.id, s."firstName", s."lastName", s."indexNumber", s.smer, s."enrollmentYear"
         FROM students s
         JOIN student_subjects ss ON ss.student_id = s.id
         WHERE ss.subject_id = $1`,
        [sheet.subject.id],
      );
      let added = 0;
      for (const s of enrolled) {
        if (existingIds.has(s.id)) continue;
        await this.rowRepo.save(this.rowRepo.create({
          sheet,
          studentId: s.id,
          studentName: `${s.lastName} ${s.firstName}`,
          indexNumber: `${s.smer} ${s.indexNumber}/${s.enrollmentYear}`,
          position: sheet.rows.length + added,
        }));
        added++;
      }
      return Ok({ added });
    } catch (e) { console.error(e); return Err("Greška pri uvozu studenata", 500); }
  }

  // ── Transfer points ────────────────────────────────────────────────────────
  async transferPoints(
    assistantId: number,
    sourceSheetId: number,
    targetSheetId: number,
    columnMapping: { sourceColId: number; targetColId: number }[],
  ): Promise<Result<{ transferred: number }>> {
    try {
      const [src, tgt] = await Promise.all([
        this.sheetRepo.findOne({ where: { id: sourceSheetId }, relations: ["subject", "rows", "rows.cells", "rows.cells.column"] }),
        this.sheetRepo.findOne({ where: { id: targetSheetId }, relations: ["subject", "rows", "rows.cells", "rows.cells.column"] }),
      ]);
      if (!src || !tgt) return Err("Tabela nije pronađena", 404);
      const [srcAccess, tgtAccess] = await Promise.all([
        this.hasSubjectAccess(assistantId, src.subject.id),
        this.hasSubjectAccess(assistantId, tgt.subject.id),
      ]);
      if (!srcAccess || !tgtAccess) return Err("Nemate pristup", 403);

      let transferred = 0;
      for (const srcRow of src.rows) {
        if (!srcRow.studentId) continue;
        const tgtRow = tgt.rows.find((r) => r.studentId === srcRow.studentId);
        if (!tgtRow) continue;
        for (const { sourceColId, targetColId } of columnMapping) {
          const srcCell = srcRow.cells.find((c) => c.column.id === sourceColId);
          if (!srcCell || !srcCell.value) continue;
          const tgtCol = await this.colRepo.findOne({ where: { id: targetColId } });
          if (!tgtCol) continue;
          const existing = await this.cellRepo.findOne({ where: { row: { id: tgtRow.id }, column: { id: targetColId } } });
          if (existing) {
            await this.cellRepo.update(existing.id, { value: srcCell.value });
          } else {
            await this.cellRepo.save(this.cellRepo.create({ row: tgtRow, column: tgtCol, value: srcCell.value }));
          }
          transferred++;
        }
        await this.rowRepo.update(tgtRow.id, { transferredFromYear: src.academicYear });
      }
      return Ok({ transferred });
    } catch (e) { console.error(e); return Err("Greška pri prenosu poena", 500); }
  }
}
