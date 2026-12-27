import type { TFunction } from "i18next";
import type { Subject } from "../../../shared/models/Subject";

/** The short facts shown under a subject's name. Rules that are not set are left out. */
export function subjectFacts(subject: Subject, t: TFunction): string[] {
  const hours = ["lecture", "exercise_auditory", "exercise_computer"].map((type) => subject.weeklyHours?.[type] ?? 0);
  return [
    subject.code,
    subject.academicYear,
    subject.smer,
    hours.some(Boolean) ? t("detailPanel.weeklyHours", { value: hours.join("+") }) : "",
    subject.absenceThreshold > 0 ? t("detailPanel.maxAbsences", { value: subject.absenceThreshold }) : "",
    subject.minAttendancePct != null ? t("detailPanel.minAttendance", { value: subject.minAttendancePct }) : "",
  ].filter(Boolean);
}
