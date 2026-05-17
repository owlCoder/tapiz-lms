import { IScoresheetVersionBaseService } from "../../Domain/services/scoresheet/version/IScoresheetVersionBaseService";
import { Result } from "../../shared/result";
import { SheetVersion } from "../../Domain/models/SheetVersion";
import { IScoresheetVersionService } from "../../Domain/services/facades/IScoresheetVersionService";

export class ScoresheetVersionServiceFacade implements IScoresheetVersionService {
  constructor(private readonly baseService: IScoresheetVersionBaseService) {}

  async createVersion(params: { sheetId: number; assistantId: number; label: string; snapshot: object }): Promise<Result<SheetVersion>> {
    return this.baseService.createVersion(params);
  }

  async getVersionsBySheet(sheetId: number): Promise<Result<SheetVersion[]>> {
    return this.baseService.getVersionsBySheet(sheetId);
  }

  async getVersionById(versionId: number): Promise<Result<SheetVersion | null>> {
    return this.baseService.getVersionById(versionId);
  }
}
