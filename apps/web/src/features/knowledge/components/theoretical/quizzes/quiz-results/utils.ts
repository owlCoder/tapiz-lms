import type { StudentAttemptRowDto } from "../../../../models/Quiz";
import type { StudentGroup } from "./types";
import { dateLocale } from "../../../../../../utils/date";

export function formatAttemptDate(value: string | null) {
  if (!value) return "-";
  return new Date(value).toLocaleString(dateLocale());
}

export function formatScorePercent(score: number | null, maxScore: number | null) {
  if (score === null || !maxScore) return "-";
  return `${Math.round((score / maxScore) * 100)}%`;
}

export function groupByStudent(submissions: StudentAttemptRowDto[]): StudentGroup[] {
  const groupsByStudentId = new Map<number, StudentGroup>();

  for (const submission of submissions) {
    if (!groupsByStudentId.has(submission.studentId)) {
      groupsByStudentId.set(submission.studentId, {
        studentId: submission.studentId,
        studentName: submission.studentName,
        indexLabel: `${submission.smer} ${submission.indexNumber}/${submission.enrollmentYear}`,
        attempts: [],
        best: submission,
      });
    }

    const group = groupsByStudentId.get(submission.studentId)!;
    group.attempts.push(submission);
    if ((submission.score ?? 0) > (group.best.score ?? 0)) {
      group.best = submission;
    }
  }

  return Array.from(groupsByStudentId.values()).sort(
    (left, right) => (right.best.score ?? 0) - (left.best.score ?? 0)
  );
}
