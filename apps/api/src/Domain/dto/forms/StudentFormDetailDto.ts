import { FormQuestionDto } from "./FormQuestionDto";

/**
 * A form as an enrolled student fills it. Deliberately narrower than the
 * assistant-facing FormDetailDto: it omits owner-only fields (`assistantId`,
 * `publicToken`, `isResultsPublic`, `permission`) so the student contract never
 * leaks the anonymous-submit token or ownership/results metadata.
 */
export interface StudentFormDetailDto {
  id: number;
  title: string;
  description: string | null;
  openAt: Date | null;
  closeAt: Date | null;
  subjectId: number | null;
  questions: FormQuestionDto[];
}
