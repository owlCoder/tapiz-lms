import { ScoreCell } from "./ScoreCell";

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
