import type { ReactNode } from "react";
import type { SubjectReport } from "../../../shared/models/SubjectReport";
import type { AtRiskStudent } from "../../../shared/types/StatsRow";

export interface QuickLink {
  label: string;
  to: string;
  icon: ReactNode;
  meta: string;
}

export interface SubjectOption {
  id: number;
  name: string;
  academicYear: string;
}

export interface DashboardDataModel {
  isLoading: boolean;
  totalStudents: number | null;
  activeSubjCount: number | null;
  inactiveSubjCount: number;
  weeklyReports: SubjectReport[];
  monthlyReports: SubjectReport[];
  weeklyTotalSessions: number;
  weeklyAvg: number | null;
  monthlyAvg: number | null;
  uniqueAtRisk: AtRiskStudent[];
  subjectOptions: SubjectOption[];
  subjectsSorted: SubjectReport[];
}
