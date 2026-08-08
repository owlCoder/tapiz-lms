import type { Subject } from "../../models/Subject";

export interface SubjectFromTemplateResult {
  subject: Subject;
  sheetCloned: boolean;
  clonedColumnCount: number;
  /** True when the template sheet had more columns than got cloned (a column create failed partway) — the UI should warn the user the clone is incomplete rather than reading `sheetCloned: true` as full success. */
  columnCloneIncomplete: boolean;
  copiedAssistantCount: number;
  /** Materials copied from the template (0 when `copyMaterials` was false). File attachments are never copied. */
  copiedMaterialCount: number;
  copiedSyllabusWeekCount: number;
  copiedSheetCount: number;
  copiedQuizCount: number;
  copiedFormCount: number;
  copiedPostTemplateCount: number;
}
