import type { ReactNode } from "react";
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

export interface SortThProps {
  col: SortKey;
  sortKey: SortKey;
  sortDir: SortDir;
  onToggle: (key: SortKey) => void;
  children: ReactNode;
}

export interface AbsenceRowsProps {
  students: AbsenceStudent[];
  totalSessions: number;
}

export interface AbsenceDesktopTableProps extends AbsenceRowsProps {
  sortKey: SortKey;
  sortDir: SortDir;
  onToggleSort: (key: SortKey) => void;
  labels: {
    student: string;
    index: string;
    attendance: string;
    byType: string;
  };
}
