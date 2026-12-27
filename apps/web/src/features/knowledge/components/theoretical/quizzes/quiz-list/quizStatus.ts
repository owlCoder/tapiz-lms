import type { QuizStatus } from "../../../../models/Quiz";

export const QUIZ_STATUS_VARIANT = { draft: "default", open: "success", closed: "inactive" } as const;

export const quizStatusKey = (status: QuizStatus) => `quiz.status${status.charAt(0).toUpperCase() + status.slice(1)}`;
