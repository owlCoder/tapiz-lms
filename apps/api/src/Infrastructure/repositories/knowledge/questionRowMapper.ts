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
