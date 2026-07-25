type ColumnType = "text" | "number" | "formula";

export interface Column {
  id: number;
  name: string;
  type: ColumnType;
  formula: string | null;
  position: number;
  maxPoints: number | null;
  passThreshold: number | null;
  /** Assistant-side grid collapse only — does NOT control what students see. */
  isHidden: boolean;
  /** Student publication gate. Staff views only; the student sheet endpoint strips it. */
  studentVisible?: boolean;
  /** Scheduled release (ISO). While set and in the future, students don't see the column. */
  releaseAt?: string | null;
}
