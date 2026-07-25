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
  /**
   * Student publication gate (staff views only). Absent on the student sheet endpoint, which
   * strips it: a student only ever receives columns that already passed this gate.
   */
  studentVisible?: boolean;
  /**
   * Scheduled release (ISO). While set and in the future, students don't see the column.
   * Staff views only, for the same reason as `studentVisible`.
   */
  releaseAt?: string | null;
}
