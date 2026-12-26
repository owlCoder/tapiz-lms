import type { Result } from "../../../shared/result";
import type { InstitutionBoundType } from "../../models/InstitutionBoundType";
import type { EnableByosStorageDto, StorageSettingsStatusDto } from "../../dto/storageSettings/storageSettingsDtos";

export interface IStorageSettingsService {
  getStatus(boundType: InstitutionBoundType, boundId: number): Promise<Result<StorageSettingsStatusDto>>;
  enableByosStorage(boundType: InstitutionBoundType, boundId: number, input: EnableByosStorageDto): Promise<Result<StorageSettingsStatusDto>>;
  disableByosStorage(boundType: InstitutionBoundType, boundId: number): Promise<Result<StorageSettingsStatusDto>>;
}
