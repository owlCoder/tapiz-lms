import type { ScoreRow } from "./ScoreRow";
import type { ScoreColumn } from "./ScoreColumn";

export class ScoreCell {
  id!: number;
  value!: string | null;
  row!: ScoreRow;
  column!: ScoreColumn;
}
