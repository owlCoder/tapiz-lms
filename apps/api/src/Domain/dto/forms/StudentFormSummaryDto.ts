/**
 * A subject-linked form as seen by an enrolled student: just enough to list it
 * on the dashboard / subject screen, plus whether the student already responded.
 */
export interface StudentFormSummaryDto {
  id: number;
  title: string;
  description: string | null;
  subjectId: number;
  openAt: Date | null;
  closeAt: Date | null;
  createdAt: Date;
  /** True if this student already submitted an authenticated response. */
  hasResponded: boolean;
  /** The student's own response id, when `hasResponded`. */
  responseId: number | null;
}
