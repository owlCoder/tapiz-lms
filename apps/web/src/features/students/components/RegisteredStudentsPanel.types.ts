import type { Student } from "../../../shared/models/Student";
import type { StudentSort } from "../models/studentSort";

export interface RegisteredStudentsPanelProps {
  students: Student[];
  total: number;
  loading: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  years: number[];
  majors: string[];
  year: number | null;
  major: string | null;
  onYearChange: (year: number | null) => void;
  onMajorChange: (major: string | null) => void;
  onClearFilters: () => void;
  sort: StudentSort;
  onSortChange: (sort: StudentSort) => void;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onAdd: () => void;
  refreshing: boolean;
  onRefresh: () => void;
  /** The student whose password is being reset. */
  resettingId: number | null;
  onEdit: (student: Student) => void;
  onReset: (student: Student) => void;
}
