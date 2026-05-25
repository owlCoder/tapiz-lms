import { Result } from "../../../../shared/result";

export interface ITransferService {
    transferPoints(assistantId: number, sourceSheetId: number, targetSheetId: number, columnMapping: { sourceColId: number; targetColId: number }[]): Promise<Result<{ transferred: number }>>;
}