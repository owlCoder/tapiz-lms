import type {
  CourseHealthConfidence,
  CourseHealthDeadlineDto,
  CourseHealthDto,
  CourseHealthSignalStatus,
  CourseHealthSourceSnapshot,
  CourseHealthThresholdsDto,
} from "../../../Domain/dto/courseHealth/CourseHealthDto";

export const COURSE_HEALTH_THRESHOLDS: CourseHealthThresholdsDto = Object.freeze({
  minimumEntitySample: 10,
  minimumAnswerSample: 20,
  lowCompletionPercent: 60,
  highAbandonmentPercent: 20,
  highWrongAnswerPercent: 60,
  tightWindowHours: 48,
  deadlineClusterHours: 48,
  deadlineClusterMinimumItems: 3,
  upcomingWindowDays: 7,
});

function percent(numerator: number, denominator: number): number | null {
  if (denominator <= 0) return null;
  return Math.round((numerator / denominator) * 1000) / 10;
}

function confidence(sampleSize: number, minimum: number): CourseHealthConfidence {
  if (sampleSize < minimum) return "insufficient";
  if (sampleSize < 20) return "low";
  if (sampleSize < 50) return "medium";
  return "high";
}

function thresholdStatus(value: number | null, sampleSize: number, minimum: number, warnWhen: (value: number) => boolean): CourseHealthSignalStatus {
  if (value === null || sampleSize < minimum) return "insufficient_data";
  return warnWhen(value) ? "warning" : "healthy";
}

function buildDeadlines(source: CourseHealthSourceSnapshot, now: Date, thresholds: CourseHealthThresholdsDto): CourseHealthDeadlineDto[] {
  const horizon = now.getTime() + thresholds.upcomingWindowDays * 86_400_000;
  const items = [
    ...source.activities.flatMap((item) => item.dueAt ? [{ entityType: "activity" as const, entityId: item.activityId, title: item.title, opensAt: item.opensAt, closesAt: item.dueAt }] : []),
    ...source.quizzes.flatMap((item) => item.closesAt ? [{ entityType: "quiz" as const, entityId: item.quizId, title: item.title, opensAt: item.opensAt, closesAt: item.closesAt }] : []),
  ].filter((item) => item.closesAt.getTime() >= now.getTime() && item.closesAt.getTime() <= horizon)
    .sort((a, b) => a.closesAt.getTime() - b.closesAt.getTime());

  const clusterMs = thresholds.deadlineClusterHours * 3_600_000;
  return items.map((item) => {
    const clusterSize = items.filter((candidate) => Math.abs(candidate.closesAt.getTime() - item.closesAt.getTime()) <= clusterMs).length;
    const windowHours = item.opensAt === null ? null : Math.round(((item.closesAt.getTime() - item.opensAt.getTime()) / 3_600_000) * 10) / 10;
    return {
      entityType: item.entityType,
      entityId: item.entityId,
      title: item.title,
      opensAt: item.opensAt?.toISOString() ?? null,
      closesAt: item.closesAt.toISOString(),
      windowHours,
      tightWindow: windowHours !== null && windowHours >= 0 && windowHours <= thresholds.tightWindowHours,
      clusterSize,
      clustered: clusterSize >= thresholds.deadlineClusterMinimumItems,
    };
  });
}

export function calculateCourseHealth(
  source: CourseHealthSourceSnapshot,
  now: Date = new Date(),
  thresholds: CourseHealthThresholdsDto = COURSE_HEALTH_THRESHOLDS,
): CourseHealthDto {
  const activities = source.activities.map((item) => {
    const isDue = item.dueAt !== null && item.dueAt.getTime() <= now.getTime();
    const completionPercent = isDue ? percent(item.submissions, source.enrolledStudents) : null;
    return {
      activityId: item.activityId,
      title: item.title,
      dueAt: item.dueAt?.toISOString() ?? null,
      eligibleStudents: source.enrolledStudents,
      submissions: item.submissions,
      completionPercent,
      sampleSize: source.enrolledStudents,
      confidence: confidence(source.enrolledStudents, thresholds.minimumEntitySample),
      status: !isDue
        ? "not_due" as const
        : thresholdStatus(completionPercent, source.enrolledStudents, thresholds.minimumEntitySample, (value) => value < thresholds.lowCompletionPercent),
    };
  });

  const quizzes = source.quizzes.map((item) => {
    const closed = item.closesAt !== null && item.closesAt.getTime() <= now.getTime();
    const abandonmentPercent = percent(item.abandonedAttempts, item.startedAttempts);
    const wrongAnswerPercent = percent(item.wrongAnswers, item.answeredQuestions);
    return {
      quizId: item.quizId,
      title: item.title,
      closesAt: item.closesAt?.toISOString() ?? null,
      startedAttempts: item.startedAttempts,
      submittedAttempts: item.submittedAttempts,
      abandonedAttempts: item.abandonedAttempts,
      abandonmentPercent,
      answeredQuestions: item.answeredQuestions,
      wrongAnswers: item.wrongAnswers,
      wrongAnswerPercent,
      attemptConfidence: confidence(item.startedAttempts, thresholds.minimumEntitySample),
      answerConfidence: confidence(item.answeredQuestions, thresholds.minimumAnswerSample),
      abandonmentStatus: !closed && item.abandonedAttempts === 0
        ? "not_due" as const
        : thresholdStatus(abandonmentPercent, item.startedAttempts, thresholds.minimumEntitySample, (value) => value > thresholds.highAbandonmentPercent),
      wrongAnswerStatus: thresholdStatus(wrongAnswerPercent, item.answeredQuestions, thresholds.minimumAnswerSample, (value) => value > thresholds.highWrongAnswerPercent),
    };
  });

  const deadlines = buildDeadlines(source, now, thresholds);
  const warningCount = activities.filter((item) => item.status === "warning").length
    + quizzes.filter((item) => item.abandonmentStatus === "warning").length
    + quizzes.filter((item) => item.wrongAnswerStatus === "warning").length
    + deadlines.filter((item) => item.tightWindow || item.clustered).length;
  const insufficientDataCount = activities.filter((item) => item.status === "insufficient_data").length
    + quizzes.filter((item) => item.abandonmentStatus === "insufficient_data").length
    + quizzes.filter((item) => item.wrongAnswerStatus === "insufficient_data").length;

  return {
    subject: source.subject,
    generatedAt: now.toISOString(),
    enrolledStudents: source.enrolledStudents,
    summary: {
      warningCount,
      insufficientDataCount,
      dueActivities: activities.filter((item) => item.status !== "not_due").length,
      closedQuizzes: source.quizzes.filter((item) => item.closesAt !== null && item.closesAt.getTime() <= now.getTime()).length,
      upcomingDeadlines: deadlines.length,
    },
    coverage: {
      materials: { status: "not_tracked", publishedCount: source.publishedMaterials, reason: "material_views_not_recorded" },
      activities: "submission_completion",
      quizzes: "attempts_and_submitted_answers",
    },
    thresholds,
    activities,
    quizzes,
    deadlines,
  };
}
