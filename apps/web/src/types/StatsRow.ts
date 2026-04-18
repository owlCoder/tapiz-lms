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
