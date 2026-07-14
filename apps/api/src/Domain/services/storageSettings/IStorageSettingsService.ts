import type { Result } from "../../../shared/result";
import type { LicenseBoundType } from "../../models/License";
import type { EnableByosStorageDto, StorageSettingsStatusDto } from "../../dto/storageSettings/storageSettingsDtos";

export interface IStorageSettingsService {
  getStatus(boundType: LicenseBoundType, boundId: number): Promise<Result<StorageSettingsStatusDto>>;
  enableByosStorage(boundType: LicenseBoundType, boundId: number, input: EnableByosStorageDto): Promise<Result<StorageSettingsStatusDto>>;
  disableByosStorage(boundType: LicenseBoundType, boundId: number): Promise<Result<StorageSettingsStatusDto>>;
}
