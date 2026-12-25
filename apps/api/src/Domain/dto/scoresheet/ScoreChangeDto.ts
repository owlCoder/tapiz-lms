export type ScoreChangeSource = "manual" | "import" | "transfer" | "quiz";

/** Who is writing points and through which path. Every write has to say. */
export interface ScoreChangeOrigin {
  source: ScoreChangeSource;
  /** Assistant id; null when the system writes on a student's submission. */
  changedBy: number | null;
}

export interface ScoreChangeDto {
  id: number;
  rowId: number;
  columnId: number;
  columnName: string;
  indexNumber: string | null;
  studentName: string | null;
  oldValue: string | null;
  newValue: string | null;
  source: ScoreChangeSource;
  changedByName: string | null;
  changedAt: string;
}
