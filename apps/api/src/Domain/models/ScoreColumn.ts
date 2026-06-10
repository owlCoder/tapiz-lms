import { ScoreSheet } from "./ScoreSheet";

export type ColumnType = "text" | "number" | "formula";

export class ScoreColumn {
  id!: number;
  name!: string;
  type!: ColumnType;
  formula!: string | null;
  position!: number;
  maxPoints!: number | null;
  passThreshold!: number | null;
  isHidden!: boolean;
  sheet!: ScoreSheet;
}
