import type { ScoreSheet } from "./ScoreSheet";

export type ColumnType = "text" | "number" | "formula";

export class ScoreColumn {
  id!: number;
  name!: string;
  type!: ColumnType;
  formula!: string | null;
  position!: number;
  maxPoints!: number | null;
  passThreshold!: number | null;
  /** Assistant-side grid collapse only — not a student-visibility control. */
  isHidden!: boolean;
  /** Student-facing publication gate; false hides the column from students regardless of `releaseAt`. */
  studentVisible!: boolean;
  /** While set and in the future, students don't see this column even when `studentVisible` is true. */
  releaseAt!: Date | null;
  sheet!: ScoreSheet;
}
