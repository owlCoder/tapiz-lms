import { useNamespace } from "../../../i18n/useNamespace";
import { SemesterTrack, type WeekMark } from "../../../shared/components/ui/SemesterTrack";
import type { Semester } from "../models/semester";

export function SemesterCard({ semester }: { semester: Semester }) {
  const { t } = useNamespace("dashboard");
  const marks: WeekMark[] = [];
  if (semester.examWeek) marks.push({ week: semester.examWeek, label: t("studentHome.exams"), tone: "exam" });
  if (semester.current >= 1 && semester.current <= semester.weeks) {
    marks.push({ week: semester.current, label: t("studentHome.today"), tone: "now" });
  }
  // The running week wins when both fall on it.
  marks.sort((a, b) => Number(b.tone === "now") - Number(a.tone === "now"));

  return (
    <div className="tapiz-card p-3.5 sm:p-4.5">
      <SemesterTrack
        weeks={semester.weeks}
        current={semester.current}
        marks={marks}
        label={t("studentHome.timelineLabel", { name: semester.name, current: semester.current, total: semester.weeks })}
      />
    </div>
  );
}
