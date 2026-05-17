import { ICellService } from "../scoresheet/ICellService";
import { IColumnService } from "../scoresheet/IColumnService";
import { IRowService } from "../scoresheet/IRowService";
import { ISheetService } from "../scoresheet/ISheetService";
import { IEnrollmentService } from "../scoresheet/shared/IEnrollmentService";
import { ITransferService } from "../scoresheet/transfer/ITransferService";
import { Result } from "../../../shared/result";
import { StudentSheetView } from "../../dto/scoresheet/ScoreSheetViewDto";
import { SubjectWithSheets } from "../../dto/scoresheet/SubjectWithSheets";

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