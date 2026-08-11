import apiClient from "../../client/apiClient";

export type CourseHealthConfidence = "insufficient" | "low" | "medium" | "high";
export type CourseHealthSignalStatus = "healthy" | "warning" | "insufficient_data" | "not_due";

export interface CourseHealthResult {
  subject: { id: number; name: string; code: string };
  generatedAt: string;
  enrolledStudents: number;
  summary: { warningCount: number; insufficientDataCount: number; dueActivities: number; closedQuizzes: number; upcomingDeadlines: number };
  coverage: {
    materials: { status: "not_tracked"; publishedCount: number; reason: "material_views_not_recorded" };
    activities: "submission_completion";
    quizzes: "attempts_and_submitted_answers";
  };
  thresholds: {
    minimumEntitySample: number;
    minimumAnswerSample: number;
    lowCompletionPercent: number;
    highAbandonmentPercent: number;
    highWrongAnswerPercent: number;
    tightWindowHours: number;
    deadlineClusterHours: number;
    deadlineClusterMinimumItems: number;
    upcomingWindowDays: number;
  };
  activities: Array<{
    activityId: number; title: string; dueAt: string | null; eligibleStudents: number; submissions: number;
    completionPercent: number | null; sampleSize: number; confidence: CourseHealthConfidence; status: CourseHealthSignalStatus;
  }>;
  quizzes: Array<{
    quizId: number; title: string; closesAt: string | null; startedAttempts: number; submittedAttempts: number;
    abandonedAttempts: number; abandonmentPercent: number | null; answeredQuestions: number; wrongAnswers: number;
    wrongAnswerPercent: number | null; attemptConfidence: CourseHealthConfidence; answerConfidence: CourseHealthConfidence;
    abandonmentStatus: CourseHealthSignalStatus; wrongAnswerStatus: CourseHealthSignalStatus;
  }>;
  deadlines: Array<{
    entityType: "quiz" | "activity"; entityId: number; title: string; opensAt: string | null; closesAt: string;
    windowHours: number | null; tightWindow: boolean; clusterSize: number; clustered: boolean;
  }>;
}

export const courseHealthService = {
  subject: (subjectId: number) => apiClient.get<CourseHealthResult>(`/course-health/subjects/${subjectId}`),
};
