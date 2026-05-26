import { Result } from "../../../../shared/result";
import { SheetVersion } from "../../../models/SheetVersion";
import { CreateSheetVersionDto } from "../../../dto/scoresheet/ScoreSheetPayloadDto";

export interface IScoresheetVersionBaseService {
  createVersion(params: CreateSheetVersionDto): Promise<Result<SheetVersion>>;
  getVersionsBySheet(sheetId: number): Promise<Result<SheetVersion[]>>;
  getVersionById(versionId: number): Promise<Result<SheetVersion | null>>;
}
