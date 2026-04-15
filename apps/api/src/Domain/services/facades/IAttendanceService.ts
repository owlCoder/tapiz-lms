import { IAttendanceBaseService } from "../attendance/IAttendanceCoreService";
import { IAttendanceStatisticsService } from "../attendance/IAttendanceStatisticsService";

export interface IAttendanceService extends 
  IAttendanceBaseService, 
  IAttendanceStatisticsService {
  
}