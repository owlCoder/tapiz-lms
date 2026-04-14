import { DataSource, Repository } from "typeorm";
import { ScoreSheet } from "../../../Domain/models/ScoreSheet";
import { IScoreSheetBaseRepository } from "../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { Result, Ok, Err } from "../../../core/Result";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";

export class ScoreSheetBaseRepository implements IScoreSheetBaseRepository {
  private repo: Repository<ScoreSheet>;

  constructor(dataSource: DataSource) {
    this.repo = dataSource.getRepository(ScoreSheet);
  }

  async listBySubject(subjectId: number): Promise<Result<ScoreSheet[]>> {
    try {
      const sheets = await this.repo.find({ where: { subject: { id: subjectId } }, order: { id: "DESC" } });
      return Ok(sheets);
    } catch {
      return Err("Greška pri učitavanju tabela", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getSheetFull(sheetId: number): Promise<Result<ScoreSheet | null>> {
    try {
      const sheet = await this.repo.findOne({
        where: { id: sheetId },
        relations: ["subject", "columns", "rows", "rows.cells", "rows.cells.column"],
      });
      return Ok(sheet);
    } catch {
      return Err("Greška pri učitavanju tabele", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async createSheet(data: Partial<ScoreSheet>): Promise<Result<ScoreSheet>> {
    try {
      const sheet = this.repo.create(data);
      const saved = await this.repo.save(sheet);
      return Ok(saved);
    } catch {
      return Err("Greška pri kreiranju tabele", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteSheet(sheetId: number): Promise<Result<void>> {
    try {
      await this.repo.delete(sheetId);
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju tabele", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async renameSheet(sheetId: number, name: string): Promise<Result<void>> {
    try {
      await this.repo.update(sheetId, { name });
      return Ok(undefined);
    } catch {
      return Err("Greška pri preimenovanju tabele", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}