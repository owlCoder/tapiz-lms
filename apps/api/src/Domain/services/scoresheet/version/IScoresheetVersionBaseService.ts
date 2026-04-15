import { Result } from "../../../../core/Result";
import { SheetVersion } from "../../../models/SheetVersion";

export interface IScoresheetVersionBaseService {
  createVersion(params: { sheetId: number; assistantId: number; label: string; snapshot: object; }) :  Promise<Result<SheetVersion>>;
  getVersionsBySheet(sheetId: number): Promise<Result<SheetVersion[]>>;
  getVersionById(versionId: number): Promise<Result<SheetVersion | null>>;
  deleteVersion(versionId: number): Promise<Result<void>>;
  getLatestVersion(sheetId: number): Promise<Result<SheetVersion | null>>;
  enforceVersionLimit(sheetId: number, maxVersions: number): Promise<Result<void>>;
}