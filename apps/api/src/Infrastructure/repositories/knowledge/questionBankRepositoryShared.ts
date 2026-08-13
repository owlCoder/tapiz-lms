import { QuestionBank } from "../../../Domain/models/knowledge/QuestionBank";
import { questionBanks, type questionOptions, type questions } from "../../db/schema";

export function rowToBank(row: typeof questionBanks.$inferSelect): QuestionBank {
  return Object.assign(new QuestionBank(), row);
}

export type QuestionRow = typeof questions.$inferSelect;
export type QuestionOptionRow = typeof questionOptions.$inferSelect;
