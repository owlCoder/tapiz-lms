import { Result } from "../../../shared/result";

export interface ICellService {
  setCellValue(assistantId: number, rowId: number, columnId: number, value: string): Promise<Result<void>>;
}
