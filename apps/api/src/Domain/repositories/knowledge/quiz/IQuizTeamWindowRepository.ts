import type { Result } from "../../../../shared/result";
import type { QuizTeamWindowDto } from "../../../dto/knowledge/QuizTeamWindowDto";

/** A resolved team override for one student, or `null` when the student has none. */
export interface ResolvedTeamWindow {
  teamId: number;
  teamName: string;
  opensAt: Date | null;
  closesAt: Date | null;
}

export interface IQuizTeamWindowRepository {
  /** Every override attached to a quiz, ordered by team name, for the assistant-facing list. */
  listByQuiz(quizId: number): Promise<Result<QuizTeamWindowDto[]>>;

  /**
   * Upsert one team's window. Idempotent via `uq_quiz_team_windows_quiz_team`, so two assistants
   * saving the same team concurrently cannot produce duplicate rows.
   */
  upsert(quizId: number, teamId: number, opensAt: Date | null, closesAt: Date | null): Promise<Result<QuizTeamWindowDto>>;

  /** Remove one team's override, dropping that team back to the quiz's global window. */
  remove(quizId: number, teamId: number): Promise<Result<boolean>>;

  /** True when the team belongs to the quiz's subject — the guard against cross-subject writes. */
  teamBelongsToQuizSubject(quizId: number, teamId: number): Promise<Result<boolean>>;

  /**
   * Resolve the override that applies to one student, in a SINGLE query.
   *
   * Deliberately not "fetch the student's teams, then fetch a window per team": that would be a
   * per-item fan-out on the quiz-start hot path, which the Vercel/Aiven connection budget cannot
   * afford (see apps/api/CLAUDE.md). The join does the work in one round trip.
   */
  findForStudent(quizId: number, studentId: number): Promise<Result<ResolvedTeamWindow | null>>;
}
