import { DataSource, Repository } from "typeorm";
import { ScoreSheet } from "../../entities/ScoreSheet";
import { ScoreColumn } from "../../entities/ScoreColumn";
import { ScoreRow } from "../../entities/ScoreRow";
import { ScoreCell } from "../../entities/ScoreCell";
import { IScoreSheetRepository } from "../../Domain/repositories/IScoreSheetRepository";
import { ErrorCode, StatusByCode } from "../../core/ErrorCode";
import { Result, Ok, Err } from "../../core/Result";

export class ScoreSheetRepository implements IScoreSheetRepository {
  private readonly sheetRepo: Repository<ScoreSheet>;
  private readonly colRepo: Repository<ScoreColumn>;
  private readonly rowRepo: Repository<ScoreRow>;
  private readonly cellRepo: Repository<ScoreCell>;

  constructor(dataSource: DataSource) {
    this.sheetRepo = dataSource.getRepository(ScoreSheet);
    this.colRepo = dataSource.getRepository(ScoreColumn);
    this.rowRepo = dataSource.getRepository(ScoreRow);
    this.cellRepo = dataSource.getRepository(ScoreCell);
  }

  async listBySubject(subjectId: number): Promise<Result<ScoreSheet[]>> {
    try {
      return Ok(await this.sheetRepo.find({
        where: { subject: { id: subjectId } },
        order: { createdAt: "DESC" },
        relations: ["columns"],
      }));
    } catch {
      return Err("Greška pri učitavanju tabela", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getSheetFull(sheetId: number): Promise<Result<ScoreSheet | null>> {
    try {
      return Ok(await this.sheetRepo.findOne({
        where: { id: sheetId },
        relations: ["subject", "subject.assistant", "columns", "rows", "rows.cells", "rows.cells.column"],
      }));
    } catch {
      return Err("Greška pri učitavanju tabele", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async createSheet(data: Partial<ScoreSheet>): Promise<Result<ScoreSheet>> {
    try {
      return Ok(await this.sheetRepo.save(this.sheetRepo.create(data)));
    } catch {
      return Err("Greška pri kreiranju tabele", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteSheet(sheetId: number): Promise<Result<void>> {
    try {
      await this.sheetRepo.delete(sheetId);
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju tabele", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async renameSheet(sheetId: number, name: string): Promise<Result<void>> {
    try {
      await this.sheetRepo.update(sheetId, { name });
      return Ok(undefined);
    } catch {
      return Err("Greška pri preimenovanju tabele", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async addColumn(data: Partial<ScoreColumn>): Promise<Result<ScoreColumn>> {
    try {
      return Ok(await this.colRepo.save(this.colRepo.create(data)));
    } catch {
      return Err("Greška pri dodavanju kolone", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateColumn(colId: number, updates: Partial<ScoreColumn>): Promise<Result<void>> {
    try {
      await this.colRepo.update(colId, updates);
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju kolone", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async reorderColumns(orderedIds: number[]): Promise<Result<void>> {
    try {
      // Sekvencijalno — pool max:1
      for (let i = 0; i < orderedIds.length; i++) {
        await this.colRepo.update(orderedIds[i], { position: i });
      }
      return Ok(undefined);
    } catch {
      return Err("Greška pri preuređivanju kolona", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteColumn(colId: number): Promise<Result<void>> {
    try {
      await this.colRepo.delete(colId);
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju kolone", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findColumnById(colId: number): Promise<Result<ScoreColumn | null>> {
    try {
      return Ok(await this.colRepo.findOne({ where: { id: colId }, relations: ["sheet", "sheet.subject"] }));
    } catch {
      return Err("Greška pri učitavanju kolone", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async addRow(data: Partial<ScoreRow>): Promise<Result<ScoreRow>> {
    try {
      return Ok(await this.rowRepo.save(this.rowRepo.create(data)));
    } catch {
      return Err("Greška pri dodavanju reda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteRow(rowId: number): Promise<Result<void>> {
    try {
      await this.rowRepo.delete(rowId);
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju reda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findRowById(rowId: number): Promise<Result<ScoreRow | null>> {
    try {
      return Ok(await this.rowRepo.findOne({ where: { id: rowId }, relations: ["sheet", "sheet.subject"] }));
    } catch {
      return Err("Greška pri učitavanju reda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async upsertCell(rowId: number, columnId: number, value: string): Promise<Result<void>> {
    try {
      const existing = await this.cellRepo.findOne({ where: { row: { id: rowId }, column: { id: columnId } } });
      if (existing) {
        await this.cellRepo.update(existing.id, { value });
      } else {
        const col = await this.colRepo.findOne({ where: { id: columnId } });
        if (!col) return Err("Kolona nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
        const row = await this.rowRepo.findOne({ where: { id: rowId } });
        if (!row) return Err("Red nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
        await this.cellRepo.save(this.cellRepo.create({ row, column: col, value }));
      }
      return Ok(undefined);
    } catch {
      return Err("Greška pri čuvanju vrednosti", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findEnrolledStudents(subjectId: number): Promise<Result<{
    id: number; firstName: string; lastName: string; indexNumber: number; smer: string; enrollmentYear: number;
  }[]>> {
    try {
      const rows = await this.sheetRepo.manager.query(
        `SELECT s.id, s."firstName", s."lastName", s."indexNumber", s.smer, s."enrollmentYear"
         FROM students s
         JOIN student_subjects ss ON ss.student_id = s.id
         WHERE ss.subject_id = $1`,
        [subjectId],
      );
      return Ok(rows);
    } catch {
      return Err("Greška pri učitavanju studenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateRow(rowId: number, data: Partial<ScoreRow>): Promise<Result<void>> {
    try {
      await this.rowRepo.update(rowId, data);
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju reda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

