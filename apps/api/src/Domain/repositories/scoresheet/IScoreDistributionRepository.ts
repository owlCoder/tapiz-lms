import { Result } from "../../../shared/result";

export interface ScoreColumnDefinition {
  columnId: number;
  columnName: string;
  maxPoints: number | null;
  passThreshold: number | null;
}

export interface ScoreCellValueRow {
  columnId: number;
  value: string;
}

export interface IScoreDistributionRepository {
  /** All numeric-eligible columns on a sheet (used when the caller doesn't pass a `columnId` filter). */
  getColumnsBySheet(sheetId: number): Promise<Result<ScoreColumnDefinition[]>>;
  /** Raw numeric-looking cell values for the given columns on a sheet — parsing/bucketing happens in the service layer. */
  getNumericCellValues(sheetId: number, columnIds: number[]): Promise<Result<ScoreCellValueRow[]>>;
  /** Number of rows (students) on the sheet — used to compute `ungradedCount` per column. */
  getRowCount(sheetId: number): Promise<Result<number>>;
}
