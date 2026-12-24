import { Result, Ok, ErrCode } from "../../../../shared/result";
import { MessageCode } from "../../../../shared/errorCode";
import { IScoresheetVersionBaseService } from "../../../../Domain/services/scoresheet/version/IScoresheetVersionBaseService";
import { SheetVersion } from "../../../../Domain/models/SheetVersion";
import { ISheetVersionBaseRepository } from "../../../../Domain/repositories/scoresheet/version/ISheetVersionBaseRepository";
import { CreateSheetVersionDto } from "../../../../Domain/dto/scoresheet/ScoreSheetPayloadDto";
import { IScoreSheetBaseRepository } from "../../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { IAccessHelper } from "../../../../Domain/services/scoresheet/access_helper/IAccessHelper";

const MAX_VERSIONS = 30;

export class ScoresheetVersionBaseService implements IScoresheetVersionBaseService {
  constructor(
    private readonly versionRepo: ISheetVersionBaseRepository,
    private readonly sheetBaseRepo: IScoreSheetBaseRepository,
    private readonly accessHelper: IAccessHelper,
  ) {}

  async createVersion(params: CreateSheetVersionDto): Promise<Result<SheetVersion>> {
    const { sheetId, assistantId, label, snapshot } = params;

    if (!sheetId || !assistantId || !label || !snapshot) {
      return ErrCode(MessageCode.SHEET_ID_REQUIRED);
    }

    const access = await this.requireSheetAccess(assistantId, sheetId);
    if (!access.ok) return access;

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

  async getVersionsBySheet(assistantId: number, sheetId: number): Promise<Result<SheetVersion[]>> {
    if (!sheetId) {
      return ErrCode(MessageCode.SHEET_ID_REQUIRED);
    }
    const access = await this.requireSheetAccess(assistantId, sheetId);
    if (!access.ok) return access;
    return this.versionRepo.listBySheet(sheetId);
  }

  async getVersionById(assistantId: number, versionId: number): Promise<Result<SheetVersion | null>> {
    if (!versionId) {
      return ErrCode(MessageCode.VERSION_ID_REQUIRED);
    }
    const result = await this.versionRepo.findById(versionId);
    if (!result.ok || !result.value) return result;
    const access = await this.requireSheetAccess(assistantId, result.value.sheet_id);
    if (!access.ok) return access;
    return result;
  }

  /** A snapshot holds student names and points, so history follows the same rule as the sheet itself. */
  private async requireSheetAccess(assistantId: number, sheetId: number): Promise<Result<void>> {
    const sheet = await this.sheetBaseRepo.getSheetHeader(sheetId);
    if (!sheet.ok) return sheet;
    if (!sheet.value) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, sheet.value.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    return Ok(undefined);
  }

  private async pruneOldVersions(sheetId: number): Promise<void> {
    const currentCount = await this.versionRepo.countBySheet(sheetId);
    const toDelete = currentCount - MAX_VERSIONS;
    if (toDelete > 0) await this.versionRepo.deleteOldestN(sheetId, toDelete);
  }
}
