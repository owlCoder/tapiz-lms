import { ScoreSheet } from "./ScoreSheet";
import { ScoreCell } from "./ScoreCell";

export class ScoreRow {
  id!: number;
  position!: number;
  studentId!: number | null;
  studentName!: string | null;
  indexNumber!: string | null;
  transferredFromYear!: string | null;
  sheet!: ScoreSheet;
  cells!: ScoreCell[];
}
