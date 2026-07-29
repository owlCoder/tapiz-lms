import type { Result } from "../../../shared/result";
import type {
  EffectiveQuizWindowDto,
  QuizTeamWindowDto,
  QuizTeamWindowListDto,
  SetQuizTeamWindowDto,
} from "../../dto/knowledge/QuizTeamWindowDto";

export interface IQuizAvailabilityService {
  /** Assistant-facing: the quiz's global window plus every team override. Owner-only. */
  listWindows(assistantId: number, quizId: number): Promise<Result<QuizTeamWindowListDto>>;

  /** Assistant-facing: create or replace one team's override. Owner-only. */
  setTeamWindow(
    assistantId: number,
    quizId: number,
    teamId: number,
    dto: SetQuizTeamWindowDto,
  ): Promise<Result<QuizTeamWindowDto>>;

  /** Assistant-facing: drop one team back to the quiz's global window. Owner-only. */
  clearTeamWindow(assistantId: number, quizId: number, teamId: number): Promise<Result<void>>;

  /**
   * The single resolution point for "when may this student sit this quiz".
   *
   * Used both by the student-facing read endpoint and by `QuizAttemptStartService`, so the number
   * the student is shown and the rule the server enforces can never drift apart.
   */
  resolveForStudent(quizId: number, studentId: number): Promise<Result<EffectiveQuizWindowDto>>;

  /** `true` when `at` falls inside the student's effective window. Inclusive on both bounds. */
  isOpenForStudent(quizId: number, studentId: number, at?: Date): Promise<Result<boolean>>;
}
