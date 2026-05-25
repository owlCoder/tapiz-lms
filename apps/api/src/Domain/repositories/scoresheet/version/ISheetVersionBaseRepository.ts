import { Result } from "../../../../shared/result";
import { SheetVersion } from "../../../models/SheetVersion";

export interface ISheetVersionBaseRepository {
  save(data: {sheetId: number; assistantId: number; label: string; snapshot: object; }): Promise<Result<SheetVersion>>;
  listBySheet(sheetId: number): Promise<Result<SheetVersion[]>>;
  findById(versionId: number): Promise<Result<SheetVersion | null>>;
  countBySheet(sheetId: number): Promise<number>;
  deleteOldest(sheetId: number): Promise<Result<void>>;
  deleteOldestN(sheetId: number, count: number): Promise<Result<void>>;
}
