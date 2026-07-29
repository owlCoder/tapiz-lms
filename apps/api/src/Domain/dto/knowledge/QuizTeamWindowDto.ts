/**
 * Per-team quiz availability window (proposal #52).
 *
 * A quiz has one global window (`quizzes.opensAt` / `closesAt`). A team override replaces that
 * window wholesale for the members of one `project_teams` row — it is not merged field-by-field
 * with the global window. See `QuizAvailabilityService` for the precedence rule and why.
 */
export interface QuizTeamWindowDto {
  teamId: number;
  /** Denormalized for the assistant-facing list so the UI needs no second lookup. */
  teamName: string;
  /** `null` = open-ended on that side, exactly as on the quiz's own window. */
  opensAt: Date | null;
  closesAt: Date | null;
  updatedAt: Date;
}

/** Assistant-facing view: the quiz's global window plus every team override that exists for it. */
export interface QuizTeamWindowListDto {
  quizId: number;
  /** The window that applies to any student whose team has no override row. */
  globalOpensAt: Date | null;
  globalClosesAt: Date | null;
  overrides: QuizTeamWindowDto[];
}

/** Write payload for a single team's override. Both bounds are always supplied together. */
export interface SetQuizTeamWindowDto {
  opensAt: string | null;
  closesAt: string | null;
}

/**
 * What a single student actually gets. `source` is what makes the precedence legible to the UI
 * (and to a test) rather than something the client has to re-derive.
 */
export interface EffectiveQuizWindowDto {
  quizId: number;
  opensAt: Date | null;
  closesAt: Date | null;
  /** `"team"` when a team override applied, `"global"` when the quiz's own window applied. */
  source: "global" | "team";
  /** Set only when `source === "team"`, so the student can be told which group's window this is. */
  teamId: number | null;
  teamName: string | null;
}
