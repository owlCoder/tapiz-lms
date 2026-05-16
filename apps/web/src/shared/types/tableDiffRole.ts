export interface TableDiffRow {
  key: string;
  studentName: string;
  indexNumber: string | null;
  status: "unchanged" | "changed" | "added" | "removed";
  cells: Record<string, { old: string | null; new: string | null; changed: boolean }>;
}