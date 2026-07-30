import apiClient from "../../client/apiClient";
import type { PageResult } from "../../shared/types/pagination";
import type {
  QuizSummaryDto,
  QuizDetailDto,
  QuizAttemptStartDto,
  AttemptResultDto,
  QuizResultsSummaryDto,
  QuizQuestionStatsDto,
  QuizTeamWindowDto,
  QuizTeamWindowListDto,
  EffectiveQuizWindowDto,
} from "../../contracts/knowledge/models/Quiz";

// ── Quizzes ────────────────────────────────────────────────────────────────────
export const quizService = {
  list: (subjectId: number, page = 1, limit = 10) =>
    apiClient.get<PageResult<QuizSummaryDto>>(`/knowledge/quizzes/subject/${subjectId}?page=${page}&limit=${limit}`),

  get: (quizId: number) =>
    apiClient.get<QuizDetailDto>(`/knowledge/quizzes/${quizId}`),

  create: (subjectId: number, data: {
    title: string;
    questionIds?: number[];
    opensAt?: string;
    closesAt?: string;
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
    /** Ungraded self-study: unlimited retries; the API also clears any scoreColumnId. */
    isPractice?: boolean;
    /** Lockdown mode (#41): run attempts fullscreen and record departures. Advisory only. */
    lockdownMode?: boolean;
  }) => apiClient.post<QuizDetailDto>(`/knowledge/quizzes/subject/${subjectId}`, data),

  update: (quizId: number, data: Partial<{
    title: string;
    questionIds: number[];
    opensAt: string | null;
    closesAt: string | null;
    durationMinutes: number | null;
    maxAttempts: number;
    shuffleQuestions: boolean;
    shuffleOptions: boolean;
    showResultsAfter: "submission" | "closing";
    showDetailedResults: boolean;
    scoreColumnId: number | null;
    penaltyPercent: number | null;
    drawCount: number | null;
    drawMode: "fixed" | "bank";
    drawBankId: number | null;
    drawTagIds: number[] | null;
    isPractice: boolean;
    lockdownMode: boolean;
  }>) => apiClient.patch<QuizDetailDto>(`/knowledge/quizzes/${quizId}`, data),

  delete: (quizId: number) =>
    apiClient.delete<{ message: string }>(`/knowledge/quizzes/${quizId}`),

  getResults: (quizId: number) =>
    apiClient.get<QuizResultsSummaryDto>(`/knowledge/quizzes/${quizId}/results`),

  getQuestionStats: (quizId: number) =>
    apiClient.get<QuizQuestionStatsDto>(`/knowledge/quizzes/${quizId}/question-stats`),

  // Student
  start: (quizId: number) =>
    apiClient.post<QuizAttemptStartDto>(`/knowledge/quizzes/${quizId}/start`, {}),

  saveDraft: (attemptId: number, answers: Record<number, number[]>) =>
    apiClient.patch<{ ok: boolean }>(`/knowledge/attempts/${attemptId}/draft`, { answers }),

  /**
   * Reports departures from a lockdown-mode attempt (#41).
   *
   * `at` is intentionally not part of the payload — the server stamps each event, so the record
   * cannot be backdated by a client. Advisory only: the response never affects the attempt.
   */
  recordFocusEvents: (
    attemptId: number,
    events: { kind: "fullscreen-exit" | "visibility-hidden" | "window-blur"; awayMs?: number | null }[],
  ) =>
    apiClient.post<{ ok: boolean }>(`/knowledge/attempts/${attemptId}/focus-events`, { events }),

  submit: (attemptId: number, answers: { questionId: number; selectedOptions: number[] }[]) =>
    apiClient.post<AttemptResultDto>(`/knowledge/attempts/${attemptId}/submit`, { answers }),

  getResult: (attemptId: number) =>
    apiClient.get<AttemptResultDto>(`/knowledge/attempts/${attemptId}/result`),

  getMyAttempts: (quizId: number) =>
    apiClient.get<AttemptResultDto[]>(`/knowledge/quizzes/${quizId}/my-attempts`),

  getAttemptResultForAssistant: (attemptId: number) =>
    apiClient.get<AttemptResultDto>(`/knowledge/attempts/${attemptId}/result-assistant`),

  // ── Per-team availability windows (#52) ─────────────────────────────────────
  // Assistant surface. A team override replaces the quiz's global window for that team; a team
  // with no override keeps the global one.

  listAvailability: (quizId: number) =>
    apiClient.get<QuizTeamWindowListDto>(`/knowledge/quizzes/${quizId}/availability`),

  /** Both bounds are always sent together: a partial update would merge, which this feature avoids. */
  setTeamAvailability: (quizId: number, teamId: number, data: { opensAt: string | null; closesAt: string | null }) =>
    apiClient.put<QuizTeamWindowDto>(`/knowledge/quizzes/${quizId}/availability/team/${teamId}`, data),

  clearTeamAvailability: (quizId: number, teamId: number) =>
    apiClient.delete<{ message: string }>(`/knowledge/quizzes/${quizId}/availability/team/${teamId}`),

  /** Student surface: always the signed-in student's own window — there is no id to pass. */
  getMyAvailability: (quizId: number) =>
    apiClient.get<EffectiveQuizWindowDto>(`/knowledge/quizzes/${quizId}/my-availability`),
};
