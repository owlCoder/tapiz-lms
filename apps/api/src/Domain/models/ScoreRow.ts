import { ScoreSheet } from "@Domain/models/ScoreSheet";
import { ScoreCell } from "@Domain/models/ScoreCell";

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
