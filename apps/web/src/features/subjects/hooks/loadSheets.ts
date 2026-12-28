import { scoreSheetService } from "@stative/sdk/score-sheets";
import { mapWithConcurrency } from "../../../utils/concurrency";

/** Every score table of a subject, with its rows. */
export async function loadSheets(subjectId: number) {
  const summaries = (await scoreSheetService.list(subjectId)).data;
  return mapWithConcurrency(summaries, 4, (summary) => scoreSheetService.get(summary.id).then((response) => response.data));
}
