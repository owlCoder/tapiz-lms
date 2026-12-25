import { QuestionBank } from "../../../Domain/models/knowledge/QuestionBank";
import { questionBanks } from "../../db/schema";

export function rowToBank(row: typeof questionBanks.$inferSelect): QuestionBank {
  return Object.assign(new QuestionBank(), row);
}
