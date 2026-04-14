import { DataSource, Repository } from "typeorm";
import { Result, Ok, Err } from "../../core/Result";
import { ErrorCode, StatusByCode } from "../../core/ErrorCode";
import { Assistant } from "../../Domain/models/Assistant";
import { ScoreSheet } from "../../Domain/models/ScoreSheet";
import { SheetVersion } from "../../Domain/models/SheetVersion";
import { ISheetVersionRepository } from "../../Domain/repositories/ISheetVersionRepository";

export class SheetVersionRepository implements ISheetVersionRepository {
  private readonly repo: Repository<SheetVersion>;
  private readonly sheetRepo: Repository<ScoreSheet>;
  private readonly assistantRepo: Repository<Assistant>;

  constructor(dataSource: DataSource) {
    this.repo = dataSource.getRepository(SheetVersion);
    this.sheetRepo = dataSource.getRepository(ScoreSheet);
    this.assistantRepo = dataSource.getRepository(Assistant);
  }

  async save(data: {
    sheetId: number;
    assistantId: number;
    label: string;
    snapshot: object;
  }): Promise<Result<SheetVersion>> {
    try {
      // Create a new instance with relation references (IDs only, no fetch)
      const version = this.repo.create({
        label: data.label,
        snapshot: data.snapshot,
        sheet: { id: data.sheetId } as ScoreSheet,
        assistant: { id: data.assistantId } as Assistant,
      });
      const saved = await this.repo.save(version);
      return Ok(saved);
    } catch (error) {
      return Err("Greška pri čuvanju verzije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

 async listBySheet(sheetId: number): Promise<Result<SheetVersion[]>> {
  try {
    console.log("listBySheet pozvan sa sheetId:", sheetId);
    const versions = await this.repo.find({
      where: { sheet: { id: sheetId } },
      order: { createdAt: "DESC" },
      relations: ["sheet", "assistant"],
    });
    console.log("Pronađene verzije:", versions.length);
    return Ok(versions);
  } catch (error) {
    console.error("Greška u listBySheet:", error);
    return Err("Greška pri učitavanju verzija", StatusByCode[ErrorCode.INTERNAL]);
  }
}

  async findById(versionId: number): Promise<Result<SheetVersion | null>> {
    try {
      const version = await this.repo.findOne({
        where: { id: versionId },
        relations: ["sheet", "assistant"],
      });
      return Ok(version);
    } catch {
      return Err("Greška pri učitavanju verzije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(versionId: number): Promise<Result<void>> {
    try {
      await this.repo.delete(versionId);
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju verzije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async countBySheet(sheetId: number): Promise<number> {
    try {
      return await this.repo.count({
        where: { sheet: { id: sheetId } },
      });
    } catch {
      // Return 0 on error to avoid breaking the caller
      return 0;
    }
  }

  async deleteOldest(sheetId: number): Promise<Result<void>> {
    try {
      const oldest = await this.repo.findOne({
        where: { sheet: { id: sheetId } },
        order: { createdAt: "ASC" },
      });
      if (oldest) {
        await this.repo.delete(oldest.id);
      }
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju najstarije verzije", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}