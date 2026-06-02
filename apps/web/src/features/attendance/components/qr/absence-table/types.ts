import type { AbsenceStudent } from "../../../../../shared/models/Absence";

export type SortKey = "name" | "index" | "attendance";
export type SortDir = "asc" | "desc";

export interface AbsenceTableProps {
  students: AbsenceStudent[];
  totalItems: number;
  totalSessions: number;
  page: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export interface AttendanceBarProps {
  attended: number;
  total: number;
}

export interface TypeBreakdownProps {
  byType: AbsenceStudent["byType"];
}
