import { IAttendanceBaseService } from "./IAttendanceCoreService";
import { IAttendanceStatisticsService } from "./IAttendanceStatisticsService";

export interface IAttendanceService extends 
  IAttendanceBaseService, 
  IAttendanceStatisticsService {
  
}