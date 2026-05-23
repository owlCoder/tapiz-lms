import { ICellService } from "./ICellService";
import { IColumnService } from "./IColumnService";
import { IRowService } from "./IRowService";
import { ISheetService } from "./ISheetService";
import { IEnrollmentService } from "./shared/IEnrollmentService";
import { ITransferService } from "./transfer/ITransferService";
import { Result } from "../../../shared/result";
import { StudentSheetView } from "../../dto/scoresheet/ScoreSheetViewDto";
import { SubjectWithSheets } from "../../dto/scoresheet/SubjectWithSheets";
import { StudentProgressEntry } from "./ISheetService";

export type { StudentProgressEntry };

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