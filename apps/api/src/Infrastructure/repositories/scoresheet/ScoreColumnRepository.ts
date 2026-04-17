import { DataSource, Repository } from "typeorm";
import { ScoreColumn } from "../../../Domain/models/ScoreColumn";
import { IScoreColumnRepository } from "../../../Domain/repositories/scoresheet/IScoreColumnRepository";
import { Result, Ok, Err } from "../../../core/Result";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";

export class ScoreColumnRepository implements IScoreColumnRepository {
  private repo: Repository<ScoreColumn>;

  constructor(dataSource: DataSource) {
    this.repo = dataSource.getRepository(ScoreColumn);
  }

  async addColumn(data: Partial<ScoreColumn>): Promise<Result<ScoreColumn>> {
    try {
      const col = this.repo.create(data);
      const saved = await this.repo.save(col);
      return Ok(saved);
    } catch {
      return Err("Greška pri dodavanju kolone", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateColumn(colId: number, updates: Partial<ScoreColumn>): Promise<Result<void>> {
    try {
      await this.repo.update(colId, updates);
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju kolone", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async reorderColumns(orderedIds: number[]): Promise<Result<void>> {
    try {
      for (let i = 0; i < orderedIds.length; i++) {
        await this.repo.update(orderedIds[i], { position: i });
      }
      return Ok(undefined);
    } catch {
      return Err("Greška pri redosledu kolona", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteColumn(colId: number): Promise<Result<void>> {
    try {
      await this.repo.delete(colId);
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju kolone", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findColumnById(colId: number): Promise<Result<ScoreColumn | null>> {
    try {
      const col = await this.repo.findOne({ where: { id: colId }, relations: ["sheet", "sheet.subject"] });
      return Ok(col);
    } catch {
      return Err("Greška pri učitavanju kolone", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}