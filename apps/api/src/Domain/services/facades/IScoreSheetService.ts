import { ICellService } from "../scoresheet/ICellService";
import { IColumnService } from "../scoresheet/IColumnService";
import { IRowService } from "../scoresheet/IRowService";
import { ISheetService } from "../scoresheet/ISheetService";
import { IStudentSheetQueryService } from "../scoresheet/IStudentSheetQueryService";
import { IEnrollmentService } from "../scoresheet/shared/IEnrollmentService";
import { ITransferService } from "../scoresheet/transfer/ITransferService";

export interface IScoreSheetService extends 
  ICellService, 
  IColumnService,
  IRowService,
  ISheetService,
  IStudentSheetQueryService,
  IEnrollmentService,
  ITransferService {
  
}