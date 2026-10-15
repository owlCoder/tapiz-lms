import { cacheKey } from "../../shared/cacheKey";

// 4h covers typical exam duration. Quiz/questions are immutable while open;
// explicit invalidation on update/delete (QuestionRepository + QuizCrudService) keeps data fresh.
export const QUIZ_CACHE_TTL_S = 4 * 3600;

export const quizDetailKey     = (quizId: number) => cacheKey("quiz", quizId, "detail");
export const quizQuestionsKey  = (quizId: number) => cacheKey("quiz", quizId, "questions");

/** "1"/"0": does this quiz have any team window override at all? See QuizTeamWindowRepository. */
export const quizHasTeamWindowsKey = (quizId: number) => cacheKey("quiz", quizId, "has-team-windows");
