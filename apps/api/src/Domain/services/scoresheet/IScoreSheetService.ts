import { ICellService } from "@Domain/services/scoresheet/ICellService";
import { IColumnService } from "@Domain/services/scoresheet/IColumnService";
import { IRowService } from "@Domain/services/scoresheet/IRowService";
import { ISheetService } from "@Domain/services/scoresheet/ISheetService";
import { IEnrollmentService } from "@Domain/services/scoresheet/shared/IEnrollmentService";
import { ITransferService } from "@Domain/services/scoresheet/transfer/ITransferService";
import { Result } from "@shared/result";
import { StudentSheetView } from "@Domain/dto/scoresheet/ScoreSheetViewDto";
import { SubjectWithSheets } from "@Domain/dto/scoresheet/SubjectWithSheets";
export interface IScoreSheetService extends
  ICellService,
  IColumnService,
  IRowService,
  ISheetService,
  IEnrollmentService,
  ITransferService {

  // Student-facing sheet queries (public surface only — no cache internals)
  listSubjectsWithSheetsForStudent(studentId: number): Promise<Result<SubjectWithSheets[]>>;
  getSheetForStudent(studentId: number, sheetId: number): Promise<Result<StudentSheetView>>;
}