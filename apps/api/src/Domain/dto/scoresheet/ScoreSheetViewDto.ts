import type { ColumnType } from "../../models/ScoreColumn";

/** Column shape students receive. No `studentVisible`/`releaseAt` — see `SheetColumnView`. */
export interface StudentSheetColumnView {
  id: number;
  name: string;
  type: ColumnType;
  maxPoints: number | null;
  passThreshold: number | null;
  position: number;
  formula: string | null;
  isHidden: boolean;
}

/**
 * Column shape staff receive. Extends the student shape with the publication controls:
 * `studentVisible` (hard gate) and `releaseAt` (scheduled gate). Both are staff-only — a student
 * only ever sees columns that already passed them, so echoing the schedule back would leak an
 * unpublished grading plan.
 */
export interface SheetColumnView extends StudentSheetColumnView {
  studentVisible: boolean;
  releaseAt: string | null;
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
  columns: StudentSheetColumnView[];
  row: {
    studentName: string | null;
    indexNumber: string | null;
    computedCells: Record<number, string>;
  } | null;
}
