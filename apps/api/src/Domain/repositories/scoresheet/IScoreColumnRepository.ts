import { Result } from "../../../shared/result";
import { ScoreColumn } from "../../models/ScoreColumn";

export interface NewColumnRow {
  name: string;
  type: ScoreColumn["type"];
  formula: string | null;
  position: number;
  maxPoints: number | null;
  passThreshold: number | null;
  isHidden: boolean;
  /** Optional on create — the DB default (true) applies when omitted. */
  studentVisible?: boolean;
  releaseAt?: Date | null;
}

export interface IScoreColumnRepository {
  addColumn(data: Partial<ScoreColumn>): Promise<Result<ScoreColumn>>;
  addColumns(sheetId: number, cols: NewColumnRow[]): Promise<Result<ScoreColumn[]>>;
  setFormulas(entries: Array<{ colId: number; formula: string }>): Promise<Result<void>>;
  updateColumn(colId: number, updates: Partial<ScoreColumn>): Promise<Result<void>>;
  reorderColumns(orderedIds: number[]): Promise<Result<void>>;
  deleteColumn(colId: number): Promise<Result<void>>;
  findColumnById(colId: number): Promise<Result<ScoreColumn | null>>;
}