export interface StudentStatsRow {
  firstName: string;
  lastName: string;
  indexNumber: string;
  smer: string;
  enrollmentYear: string | number;
  count: number;
  absences: number;
  ratio: number;
  status: "Ispunio" | "Rizik" | "Nedovoljno";
}
