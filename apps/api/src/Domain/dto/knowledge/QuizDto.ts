import type { QuestionOptionDto } from "./QuestionBankDto";
import type { AttemptFocusEvent } from "./AttemptFocusEvent";

export interface QuizSummaryDto {
  id: number;
  title: string;
  subject_id: number;
  opensAt: Date | null;
  closesAt: Date | null;
  durationMinutes: number | null;
  maxAttempts: number;
  showResultsAfter: "submission" | "closing";
  showDetailedResults: boolean;
  status: "draft" | "open" | "closed";
  questionCount: number;
  drawCount: number | null;
  drawMode: "fixed" | "bank";
  /** Ungraded self-study: unlimited retries, no grade written to the scoresheet. */
  isPractice: boolean;
  /** Lockdown mode (#41): the attempt runs fullscreen and departures are recorded. Never blocks. */
  lockdownMode: boolean;
  createdAt: Date;
}

export interface QuizDetailDto extends QuizSummaryDto {
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  scoreColumnId: number | null;
  penaltyPercent: number | null;
  drawCount: number | null;
  drawMode: "fixed" | "bank";
  drawBankId: number | null;
  drawTagIds: number[] | null;
  questionIds: number[];
  updatedAt: Date;
}

export interface CreateQuizDto {
  title: string;
  opensAt: string;
  closesAt: string;
  durationMinutes?: number;
  maxAttempts?: number;
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  showResultsAfter?: "submission" | "closing";
  showDetailedResults?: boolean;
  scoreColumnId?: number;
  penaltyPercent?: number;
  drawCount?: number;
  drawMode?: "fixed" | "bank";
  drawBankId?: number | null;
  drawTagIds?: number[] | null;
  isPractice?: boolean;
  lockdownMode?: boolean;
  questionIds?: number[];
}

export interface UpdateQuizDto {
  title?: string;
  opensAt?: string | null;
  closesAt?: string | null;
  durationMinutes?: number | null;
  maxAttempts?: number;
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  showResultsAfter?: "submission" | "closing";
  showDetailedResults?: boolean;
  scoreColumnId?: number | null;
  penaltyPercent?: number | null;
  drawCount?: number | null;
  drawMode?: "fixed" | "bank";
  drawBankId?: number | null;
  drawTagIds?: number[] | null;
  isPractice?: boolean;
  lockdownMode?: boolean;
  questionIds?: number[];
}

// Student-facing: questions without is_correct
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
  startedAt: Date;
  expiresAt: Date | null;
  draftAnswers: Record<number, number[]>;
  /** Lockdown mode (#41): the client runs the attempt fullscreen and reports departures. */
  lockdownMode: boolean;
}

export interface SubmitAnswerDto {
  questionId: number;
  selectedOptions: number[];
}

export interface QuizSubmitDto {
  answers: SubmitAnswerDto[];
}

/** Identifies a student-owned attempt across draft, focus, submit, and result workflows. */
export interface AttemptStudentScope {
  attemptId: number;
  studentId: number;
}

export interface AttemptResultDto {
  attemptId: number;
  score: number;
  maxScore: number;
  percentage: number;
  submittedAt: Date;
  answers?: AttemptAnswerResultDto[];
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

/** Repository projection used only for deterministic item-quality analytics. */
export interface QuestionAnalyticsDataDto {
  questionId: number;
  questionText: string;
  questionType: "single" | "multiple" | "truefalse";
  options: {
    optionId: number;
    optionText: string;
    isCorrect: boolean;
  }[];
  responses: {
    attemptId: number;
    selectedOptions: number[];
    isCorrect: boolean;
  }[];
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

export interface StudentAttemptRowDto {
  attemptId: number;
  studentId: number;
  studentName: string;
  indexNumber: string;
  smer: string;
  enrollmentYear: number;
  score: number | null;
  maxScore: number | null;
  submittedAt: Date | null;
  startedAt: Date;
  /**
   * Lockdown mode (#41). Advisory: an assistant reads these and decides. Nothing derived from
   * them affects the score, and a non-lockdown quiz simply reports 0 and an empty list.
   */
  focusLossCount: number;
  focusEvents: AttemptFocusEvent[];
}
