export type ColumnType = "text" | "number" | "formula";

export interface ScoreColumn {
  id: number;
  name: string;
  type: ColumnType;
  formula: string | null;
  position: number;
  maxPoints: number | null;
  isHidden: boolean;
}

export interface ScoreCell {
  id?: number;
  value: string | null;
  column: { id: number };
}

export interface ScoreRow {
  id: number;
  position: number;
  studentId: number | null;
  studentName: string | null;
  indexNumber: string | null;
  transferredFromYear: string | null;
  cells: ScoreCell[];
  computedCells: Record<number, string>;
}

export interface ScoreSheet {
  id: number;
  name: string;
  academicYear: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  columns: ScoreColumn[];
  rows: ScoreRow[];
}

export interface ScoreSheetSummary {
  id: number;
  name: string;
  academicYear: string;
  isActive: boolean;
  createdAt: string;
  columns: ScoreColumn[];
}
