import { DataSource, Repository } from "typeorm";
import { ScoreRow } from "../../../Domain/models/ScoreRow";
import { IScoreRowRepository } from "../../../Domain/repositories/scoresheet/IScoreRowRepository";
import { Result, Ok, Err } from "../../../core/Result";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";

export class ScoreRowRepository implements IScoreRowRepository {
  private repo: Repository<ScoreRow>;

  constructor(dataSource: DataSource) {
    this.repo = dataSource.getRepository(ScoreRow);
  }

  async addRow(data: Partial<ScoreRow>): Promise<Result<ScoreRow>> {
    try {
      const row = this.repo.create(data);
      const saved = await this.repo.save(row);
      return Ok(saved);
    } catch {
      return Err("Greška pri dodavanju reda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateRow(rowId: number, data: Partial<ScoreRow>): Promise<Result<void>> {
    try {
      await this.repo.update(rowId, data);
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju reda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteRow(rowId: number): Promise<Result<void>> {
    try {
      await this.repo.delete(rowId);
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju reda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findRowById(rowId: number): Promise<Result<ScoreRow | null>> {
    try {
      const row = await this.repo.findOne({ where: { id: rowId }, relations: ["sheet", "sheet.subject"] });
      return Ok(row);
    } catch {
      return Err("Greška pri učitavanju reda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}