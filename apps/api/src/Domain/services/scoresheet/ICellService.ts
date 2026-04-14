import { Result } from "../../../core/Result";

export interface ICellService {
  setCellValue(assistantId: number, rowId: number, columnId: number, value: string): Promise<Result<void>>;
}