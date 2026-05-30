import { Result, Ok, Err } from "../../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../../shared/errorCode";
import { IScoresheetVersionBaseService } from "../../../../Domain/services/scoresheet/version/IScoresheetVersionBaseService";
import { SheetVersion } from "../../../../Domain/models/SheetVersion";
import { ISheetVersionBaseRepository } from "../../../../Domain/repositories/scoresheet/version/ISheetVersionBaseRepository";
import { CreateSheetVersionDto } from "../../../../Domain/dto/scoresheet/ScoreSheetPayloadDto";

const MAX_VERSIONS = 30;

export class ScoresheetVersionBaseService implements IScoresheetVersionBaseService {
  constructor(private readonly versionRepo: ISheetVersionBaseRepository) {}

  async createVersion(params: CreateSheetVersionDto): Promise<Result<SheetVersion>> {
    const { sheetId, assistantId, label, snapshot } = params;

    if (!sheetId || !assistantId || !label || !snapshot) {
      return Err(
        "Nedostaju obavezni podaci za kreiranje verzije",
        StatusByCode[ErrorCode.VALIDATION]
      );
    }

    const saveResult = await this.versionRepo.save({
      sheetId,
      assistantId,
      label,
      snapshot,
    });

    if (!saveResult.ok) return saveResult;

    await this.pruneOldVersions(sheetId);

    return Ok(saveResult.value);
  }

  async getVersionsBySheet(sheetId: number): Promise<Result<SheetVersion[]>> {
    if (!sheetId) {
      return Err("ID lista je obavezan", StatusByCode[ErrorCode.VALIDATION]);
    }
    return this.versionRepo.listBySheet(sheetId);
  }

  async getVersionById(versionId: number): Promise<Result<SheetVersion | null>> {
    if (!versionId) {
      return Err("ID verzije je obavezan", StatusByCode[ErrorCode.VALIDATION]);
    }
    return this.versionRepo.findById(versionId);
  }

  private async pruneOldVersions(sheetId: number): Promise<void> {
    const currentCount = await this.versionRepo.countBySheet(sheetId);
    const toDelete = currentCount - MAX_VERSIONS;
    if (toDelete > 0) await this.versionRepo.deleteOldestN(sheetId, toDelete);
  }
}
