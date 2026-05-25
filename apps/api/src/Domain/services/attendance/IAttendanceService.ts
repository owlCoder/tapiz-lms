import { IAttendanceBaseService } from "@Domain/services/attendance/IAttendanceCoreService";
import { IAttendanceStatisticsService } from "@Domain/services/attendance/IAttendanceStatisticsService";

export interface IAttendanceService extends 
  IAttendanceBaseService, 
  IAttendanceStatisticsService {
  
}