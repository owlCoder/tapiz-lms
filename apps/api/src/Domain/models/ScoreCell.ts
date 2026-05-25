import { ScoreRow } from "@Domain/models/ScoreRow";
import { ScoreColumn } from "@Domain/models/ScoreColumn";

export class ScoreCell {
  id!: number;
  value!: string | null;
  row!: ScoreRow;
  column!: ScoreColumn;
}
