
import { Result, Ok, Err } from "../../../../core/Result";
import { ErrorCode, StatusByCode } from "../../../../core/ErrorCode";
import { IScoresheetVersionBaseService } from "../../../../Domain/services/scoresheet/version/IScoresheetVersionBaseService";
import { SheetVersion } from "../../../../Domain/models/SheetVersion";
import { ISheetVersionBaseRepository } from "../../../../Domain/repositories/scoresheet/version/ISheetVersionBaseRepository";

export class ScoresheetVersionBaseService implements IScoresheetVersionBaseService {
  constructor(private readonly versionRepo: ISheetVersionBaseRepository) {}

  async createVersion(params: {
    sheetId: number;
    assistantId: number;
    label: string;
    snapshot: object;
  }): Promise<Result<SheetVersion>> {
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

  async deleteVersion(versionId: number): Promise<Result<void>> {
    if (!versionId) {
      return Err("ID verzije je obavezan", StatusByCode[ErrorCode.VALIDATION]);
    }
    return this.versionRepo.delete(versionId);
  }

  async getLatestVersion(sheetId: number): Promise<Result<SheetVersion | null>> {
    if (!sheetId) {
      return Err("ID lista je obavezan", StatusByCode[ErrorCode.VALIDATION]);
    }

    const versionsResult = await this.versionRepo.listBySheet(sheetId);
    if (!versionsResult.ok) return versionsResult;

    const versions = versionsResult.value;
    if (versions.length === 0) return Ok(null);

    // listBySheet returns ordered by createdAt DESC (newest first)
    return Ok(versions[0]);
  }

  async enforceVersionLimit(
    sheetId: number,
    maxVersions: number
  ): Promise<Result<void>> {
    if (!sheetId) {
      return Err("ID lista je obavezan", StatusByCode[ErrorCode.VALIDATION]);
    }
    if (maxVersions <= 0) {
      return Ok(undefined); // no limit or invalid limit
    }

    const currentCount = await this.versionRepo.countBySheet(sheetId);
    const toDelete = currentCount - maxVersions;

    if (toDelete > 0) {
      for (let i = 0; i < toDelete; i++) {
        const deleteResult = await this.versionRepo.deleteOldest(sheetId);
        if (!deleteResult.ok) return deleteResult;
      }
    }

    return Ok(undefined);
  }
}