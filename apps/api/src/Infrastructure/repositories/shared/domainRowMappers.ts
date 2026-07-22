import { Subject } from "../../../Domain/models/Subject";
import { Assistant } from "../../../Domain/models/Assistant";
import type { subjects, assistants } from "../../db/schema";

/**
 * Plain `Object.assign(new X(), row)` mappers, shared by repositories that select the full
 * `subjects`/`assistants` row shape (no column projection). Repositories that project a narrower
 * column subset (e.g. `SubjectBaseRepository`'s `AssistantSafe`) or need field-by-field
 * transformation keep their own local mapper — this is only for the identical full-row case.
 */
export function rowToSubject(row: typeof subjects.$inferSelect): Subject {
  return Object.assign(new Subject(), row);
}

export function rowToAssistant(row: typeof assistants.$inferSelect): Assistant {
  return Object.assign(new Assistant(), row);
}
