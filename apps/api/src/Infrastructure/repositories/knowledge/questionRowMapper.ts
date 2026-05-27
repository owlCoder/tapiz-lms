import { asc, inArray } from "drizzle-orm";
import type { Db } from "../../db/index";
import type { QuestionDetailDto } from "../../../Domain/dto/knowledge/QuestionBankDto";
import { questions, questionOptions } from "../../db/schema";

export function mapQuestionDetailDto(
  qRow: typeof questions.$inferSelect,
  optRows: (typeof questionOptions.$inferSelect)[],
): QuestionDetailDto {
  return {
    id:          qRow.id,
    text:        qRow.text,
    type:        qRow.type as "single" | "multiple" | "truefalse",
    points:      qRow.points,
    explanation: qRow.explanation,
    position:    qRow.position,
    options:     optRows.map(o => ({ id: o.id, text: o.text, is_correct: o.is_correct, position: o.position })),
  };
}

export async function loadOptionsByQuestion(
  db: Db,
  questionIds: number[],
): Promise<Map<number, (typeof questionOptions.$inferSelect)[]>> {
  const map = new Map<number, (typeof questionOptions.$inferSelect)[]>();
  if (questionIds.length === 0) return map;
  const allOptions = await db
    .select()
    .from(questionOptions)
    .where(inArray(questionOptions.question_id, questionIds))
    .orderBy(asc(questionOptions.position));
  for (const o of allOptions) {
    const list = map.get(o.question_id) ?? [];
    list.push(o);
    map.set(o.question_id, list);
  }
  return map;
}
