import type { IScoreColumnRepository } from "../../../Domain/repositories/scoresheet/IScoreColumnRepository";
import { Ok, ErrCode, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";

/** A score column linked to a quiz, practical work or team must sit in a sheet of the same subject. */
export async function assertColumnInSubject(
  columns: IScoreColumnRepository,
  subjectId: number,
  scoreColumnId: number,
): Promise<Result<void>> {
  const column = await columns.findColumnById(scoreColumnId);
  if (!column.ok) return column;
  if (column.value?.sheet?.subject?.id !== subjectId) return ErrCode(MessageCode.COLUMN_NOT_FOUND);
  return Ok(undefined);
}
