import type { MyAttendance } from "../../../shared/models/Attendance";
import type { SessionType } from "../../../constants/SessionTypes";
import type { buildChartData, ExamEligibilityStats } from "../../../utils/attendance";

export interface PerTypeData {
  type: SessionType;
  attendances: MyAttendance[];
  totalSessions: number;
  attended: number;
  pct: number;
  missing: number;
  absenceThreshold: number;
  remainingAbsences: number;
  meetsRequirement: boolean;
  streak: number;
  doughnutData: ReturnType<typeof buildChartData>["doughnut"];
  examEligibility: ExamEligibilityStats | null;
}
