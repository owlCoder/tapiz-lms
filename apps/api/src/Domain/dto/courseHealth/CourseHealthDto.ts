export type CourseHealthConfidence = "insufficient" | "low" | "medium" | "high";
export type CourseHealthSignalStatus = "healthy" | "warning" | "insufficient_data" | "not_due";

export interface CourseHealthThresholdsDto {
  minimumEntitySample: number;
  minimumAnswerSample: number;
  lowCompletionPercent: number;
  highAbandonmentPercent: number;
  highWrongAnswerPercent: number;
  tightWindowHours: number;
  deadlineClusterHours: number;
  deadlineClusterMinimumItems: number;
  upcomingWindowDays: number;
}

export interface CourseHealthActivityDto {
  activityId: number;
  title: string;
  dueAt: string | null;
  eligibleStudents: number;
  submissions: number;
  completionPercent: number | null;
  sampleSize: number;
  confidence: CourseHealthConfidence;
  status: CourseHealthSignalStatus;
}

export interface CourseHealthQuizDto {
  quizId: number;
  title: string;
  closesAt: string | null;
  startedAttempts: number;
  submittedAttempts: number;
  abandonedAttempts: number;
  abandonmentPercent: number | null;
  answeredQuestions: number;
  wrongAnswers: number;
  wrongAnswerPercent: number | null;
  attemptConfidence: CourseHealthConfidence;
  answerConfidence: CourseHealthConfidence;
  abandonmentStatus: CourseHealthSignalStatus;
  wrongAnswerStatus: CourseHealthSignalStatus;
}

export interface CourseHealthDeadlineDto {
  entityType: "quiz" | "activity";
  entityId: number;
  title: string;
  opensAt: string | null;
  closesAt: string;
  windowHours: number | null;
  tightWindow: boolean;
  clusterSize: number;
  clustered: boolean;
}

export interface CourseHealthDto {
  subject: { id: number; name: string; code: string };
  generatedAt: string;
  enrolledStudents: number;
  summary: {
    warningCount: number;
    insufficientDataCount: number;
    dueActivities: number;
    closedQuizzes: number;
    upcomingDeadlines: number;
  };
  coverage: {
    materials: {
      status: "not_tracked";
      publishedCount: number;
      reason: "material_views_not_recorded";
    };
    activities: "submission_completion";
    quizzes: "attempts_and_submitted_answers";
  };
  thresholds: CourseHealthThresholdsDto;
  activities: CourseHealthActivityDto[];
  quizzes: CourseHealthQuizDto[];
  deadlines: CourseHealthDeadlineDto[];
}

export interface CourseHealthSourceActivity {
  activityId: number;
  title: string;
  opensAt: Date | null;
  dueAt: Date | null;
  submissions: number;
}

export interface CourseHealthSourceQuiz {
  quizId: number;
  title: string;
  opensAt: Date | null;
  closesAt: Date | null;
  durationMinutes: number | null;
  startedAttempts: number;
  submittedAttempts: number;
  abandonedAttempts: number;
  answeredQuestions: number;
  wrongAnswers: number;
}

export interface CourseHealthSourceSnapshot {
  subject: { id: number; name: string; code: string };
  enrolledStudents: number;
  publishedMaterials: number;
  activities: CourseHealthSourceActivity[];
  quizzes: CourseHealthSourceQuiz[];
}
