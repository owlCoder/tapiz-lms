import type { QuestionOptionDto } from "./QuestionBank";

export type QuizStatus = "draft" | "open" | "closed";
export type ShowResultsAfter = "submission" | "closing";
export type QuizDrawMode = "fixed" | "bank";

export interface QuizSummaryDto {
  id: number;
  title: string;
  subject_id: number;
  opensAt: string | null;
  closesAt: string | null;
  durationMinutes: number | null;
  maxAttempts: number;
  showResultsAfter: ShowResultsAfter;
  showDetailedResults: boolean;
  status: QuizStatus;
  questionCount: number;
  drawCount: number | null;
  drawMode: QuizDrawMode;
  /** Ungraded self-study: unlimited retries, no grade written to the scoresheet. */
  isPractice: boolean;
  lockdownMode: boolean;
  createdAt: string;
}

export interface QuizDetailDto extends QuizSummaryDto {
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  scoreColumnId: number | null;
  penaltyPercent: number | null;
  drawBankId: number | null;
  drawTagIds: number[] | null;
  questionIds: number[];
  updatedAt: string;
}

export interface AttemptQuestionDto {
  id: number;
  text: string;
  type: "single" | "multiple" | "truefalse";
  points: number;
  options: QuestionOptionDto[];
}

export interface QuizAttemptStartDto {
  attemptId: number;
  quizId: number;
  title: string;
  durationMinutes: number | null;
  questions: AttemptQuestionDto[];
  startedAt: string;
  expiresAt: string | null;
  draftAnswers: Record<number, number[]>;
  /** Lockdown mode (#41): run the attempt fullscreen and report departures. Advisory, never blocks. */
  lockdownMode: boolean;
}

export interface AttemptAnswerResultDto {
  questionId: number;
  questionText: string;
  selectedOptions: number[];
  isCorrect: boolean;
  points: number;
  earnedPoints: number;
  explanation: string | null;
}

export interface AttemptResultDto {
  attemptId: number;
  score: number;
  maxScore: number;
  percentage: number;
  submittedAt: string;
  answers?: AttemptAnswerResultDto[];
}

/** One recorded departure from a lockdown-mode attempt (#41). */
export interface AttemptFocusEvent {
  at: string;
  kind: "fullscreen-exit" | "visibility-hidden" | "window-blur";
  /** Milliseconds away, or null when the student had not returned when this was recorded. */
  awayMs: number | null;
}

export interface StudentAttemptRowDto {
  attemptId: number;
  studentId: number;
  studentName: string;
  indexNumber: string;
  smer: string;
  enrollmentYear: number;
  score: number | null;
  maxScore: number | null;
  submittedAt: string | null;
  startedAt: string;
  /** Lockdown mode (#41). Advisory: an assistant reads these and decides. */
  focusLossCount: number;
  focusEvents: AttemptFocusEvent[];
}

export interface QuizResultsSummaryDto {
  quizId: number;
  title: string;
  totalSubmissions: number;
  avgScore: number | null;
  maxPossible: number;
  distribution: { range: string; count: number }[];
  submissions: StudentAttemptRowDto[];
}

export type DiscriminationLabel = "good" | "fair" | "poor";
export type AnalysisConfidence = "insufficient" | "limited" | "moderate" | "high";
export type QuestionQualitySignal =
  | "too_easy"
  | "too_hard"
  | "non_functioning_distractor"
  | "low_discrimination"
  | "negative_discrimination";

export interface QuestionStatEntry {
  questionId: number;
  questionText: string;
  totalAnswers: number;
  correctCount: number;
  incorrectCount: number;
  correctPercentage: number;
  difficulty: "easy" | "medium" | "hard";
  discrimination: number | null;
  discriminationLabel: DiscriminationLabel | null;
  suspectFlag: boolean;
  quality: {
    status: "insufficient_data" | "healthy" | "review";
    confidence: AnalysisConfidence;
    responseCount: number;
    minimumResponses: number;
    sufficientData: boolean;
    reviewCandidate: boolean;
    signals: QuestionQualitySignal[];
  };
  options: {
    optionId: number;
    optionText: string;
    isCorrect: boolean;
    selectionCount: number;
    selectionPercentage: number;
    status: "correct_option" | "functioning" | "non_functioning" | "insufficient_data";
  }[];
}

export interface QuizQuestionStatsDto {
  quizId: number;
  totalAttempts: number;
  minimumResponses: number;
  questions: QuestionStatEntry[];
}

// ── Per-team availability windows (proposal #52) ───────────────────────────────

/**
 * One team's override of a quiz's availability window.
 *
 * An override REPLACES the quiz's global window for that team's members; it is not merged with it
 * field by field. A `null` bound therefore means open-ended for that team, NOT "inherit the quiz's
 * value". Students whose team has no override keep the global window.
 */
export interface QuizTeamWindowDto {
  teamId: number;
  teamName: string;
  opensAt: string | null;
  closesAt: string | null;
  updatedAt: string;
}

/** The quiz's global window plus every team override, so the UI can show what an override replaces. */
export interface QuizTeamWindowListDto {
  quizId: number;
  globalOpensAt: string | null;
  globalClosesAt: string | null;
  overrides: QuizTeamWindowDto[];
}

/** The single window that applies to the signed-in student, and where it came from. */
export interface EffectiveQuizWindowDto {
  quizId: number;
  opensAt: string | null;
  closesAt: string | null;
  source: "global" | "team";
  teamId: number | null;
  teamName: string | null;
}
