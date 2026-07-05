import type { ColumnType } from "../../models/ScoreColumn";

export interface SheetColumnView {
  id: number;
  name: string;
  type: ColumnType;
  maxPoints: number | null;
  passThreshold: number | null;
  position: number;
  formula: string | null;
  isHidden: boolean;
}

export interface SheetRowView {
  id: number;
  position: number;
  studentId: number | null;
  studentName: string | null;
  indexNumber: string | null;
  transferredFromYear: string | null;
  computedCells: Record<number, string>;
}

export interface SheetFullView {
  id: number;
  name: string;
  academicYear: string;
  isLocked?: boolean;
  subject: { id: number; name: string; code: string };
  columns: SheetColumnView[];
  rows: SheetRowView[];
}

export interface StudentSheetView {
  sheetId: number;
  sheetName: string;
  academicYear: string;
  subjectName: string;
  subjectCode: string;
  columns: SheetColumnView[];
  row: {
    studentName: string | null;
    indexNumber: string | null;
    computedCells: Record<number, string>;
  } | null;
}
