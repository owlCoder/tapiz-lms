import { ScoreRow } from "./ScoreRow";
import { ScoreColumn } from "./ScoreColumn";

export class ScoreCell {
  id!: number;
  value!: string | null;
  row!: ScoreRow;
  column!: ScoreColumn;
}
