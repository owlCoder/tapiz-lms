import type { CompareOp } from "@tapizlabs/sdk/exams";

/** Row being edited - ids and threshold stay unset until the teacher fills them in. */
export interface EditableCondition {
  sheetId: number | null;
  columnId: number | null;
  operator: CompareOp;
  thresholdValue: string;
}

export interface EligibilitySheet {
  id: number;
  name: string;
  columns?: { id: number; name: string; type: string; position: number }[];
}
