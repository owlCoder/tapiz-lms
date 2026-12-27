import type { MyAttendance } from "../../../shared/models/Attendance";
import type { Subject } from "../../../shared/models/Subject";
import { attendanceByType } from "../../../utils/attendance";

/** How a subject's attendance stands, worst first. */
export type Standing = "belowExam" | "overLimit" | "atLimit" | "meetsExam" | "fine" | "noSessions";

export interface SubjectAttendance {
  attended: number;
  total: number;
  pct: number | null;
  standing: Standing;
  /** The subject's condition for sitting the exam, when it has one. */
  minPct: number | null;
}

/** The same rules as the subject's own page, summed over its session types. */
export function subjectAttendance(
  subject: Subject,
  sessions: ReadonlyArray<{ sessionType: string; sessionNumber: number }>,
  attendances: MyAttendance[],
): SubjectAttendance {
  const types = attendanceByType(attendances, sessions, subject);
  const attended = types.reduce((sum, type) => sum + type.attended, 0);
  const total = types.reduce((sum, type) => sum + type.totalSessions, 0);
  const standing: Standing = total === 0 ? "noSessions"
    : types.some((type) => type.examEligibility?.isEligible === false) ? "belowExam"
      : types.some((type) => !type.meetsRequirement) ? "overLimit"
        : types.some((type) => type.missing > 0 && type.remainingAbsences === 0) ? "atLimit"
          : subject.minAttendancePct !== null ? "meetsExam" : "fine";
  return { attended, total, pct: total === 0 ? null : Math.round((attended / total) * 100), standing, minPct: subject.minAttendancePct };
}

export function isUnderCondition(standing: Standing) {
  return standing === "belowExam" || standing === "overLimit";
}
