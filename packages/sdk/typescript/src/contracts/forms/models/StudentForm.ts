/** A subject-linked form as an enrolled student sees it on the dashboard / subject screen. */
export interface StudentFormSummary {
  id: number;
  title: string;
  description: string | null;
  subjectId: number;
  openAt: string | null;
  closeAt: string | null;
  createdAt: string;
  /** True if the student already submitted an authenticated response. */
  hasResponded: boolean;
  /** The student's own response id, when `hasResponded`. */
  responseId: number | null;
}

/** The student's own previously-submitted response (for the "your answer" view). */
export interface StudentFormResponse {
  id: number;
  formId: number;
  answers: Record<string, string | string[]>;
  submittedAt: string;
}

import { QuestionCondition, QuestionType } from "../../../types/question";

export interface StudentFormQuestion {
  id?: number;
  label: string;
  type: QuestionType;
  required: boolean;
  options: string[];
  position?: number;
  condition?: QuestionCondition | null;
}

/**
 * A form as an enrolled student fills it. Narrower than the assistant `Form`:
 * no owner-only fields (`assistantId`, `publicToken`, `isResultsPublic`,
 * `permission`) — the student contract never receives the anonymous-submit token.
 */
export interface StudentFormDetail {
  id: number;
  title: string;
  description: string | null;
  openAt: string | null;
  closeAt: string | null;
  subjectId: number | null;
  questions: StudentFormQuestion[];
}
