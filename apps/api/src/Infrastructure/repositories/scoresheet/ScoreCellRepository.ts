import { DataSource, Repository } from "typeorm";
import { ScoreCell } from "../../../Domain/models/ScoreCell";
import { IScoreCellRepository } from "../../../Domain/repositories/scoresheet/IScoreCellRepository";
import { Result, Ok, Err } from "../../../core/Result";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";

export class ScoreCellRepository implements IScoreCellRepository {
  private repo: Repository<ScoreCell>;

  constructor(dataSource: DataSource) {
    this.repo = dataSource.getRepository(ScoreCell);
  }

  async upsertCell(rowId: number, columnId: number, value: string): Promise<Result<void>> {
    try {
      const existing = await this.repo.findOne({ where: { row: { id: rowId }, column: { id: columnId } } });
      if (existing) {
        existing.value = value;
        await this.repo.save(existing);
      } else {
        const cell = this.repo.create({ row: { id: rowId }, column: { id: columnId }, value });
        await this.repo.save(cell);
      }
      return Ok(undefined);
    } catch {
      return Err("Greška pri čuvanju ćelije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}