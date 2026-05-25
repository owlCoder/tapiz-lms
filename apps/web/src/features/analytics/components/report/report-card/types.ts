import type { SubjectReport } from "../../../../../shared/models/SubjectReport";

export type Tab = "overview" | "students";

export type LowestSession = {
  sessionNumber: number;
  sessionType?: string;
  count: number;
  pct: number;
};

export type AtRiskStudent = SubjectReport["studentsAtRisk"][number] & {
  attended: number;
  totalSessions: number;
  attendancePct: number;
  remainingAllowed: number;
};
