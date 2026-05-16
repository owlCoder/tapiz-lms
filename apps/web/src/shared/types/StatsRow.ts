export type SortKey = "student" | "index" | "count" | "ratio" | "status";
export type SortDir = "asc" | "desc";

export type Row = {
  lastName: string;
  firstName: string;
  indexNumber: string;
  enrollmentYear: number | string;
  smer: string;
  count: number;
  ratio: number;
  absences: number;
  status: "Ispunio" | "Rizik" | "Nedovoljno";
};

export type AtRiskStudent = {
  studentId: number;
  firstName: string;
  lastName: string;
  indexNumber: string;
  enrollmentYear: number | string;
  smer: string;
  subjectName: string;
  subjectCode: string;
  attended: number;
  totalSessions: number;
  attendancePct: number;
  remainingAllowed: number;
  threshold: number;
};