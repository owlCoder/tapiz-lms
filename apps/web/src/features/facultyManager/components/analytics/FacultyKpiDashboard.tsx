import type { ReactElement } from "react";
import { useTranslation } from "react-i18next";
import { Users, UserCheck, Book, WarningTriangle, Surface } from "@tapizlabs/ui";
import { TileDoodle } from "../../../dashboard";
import { useFacultyKpi } from "../../hooks/useFacultyAnalytics";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";

export function FacultyKpiDashboard() {
  const { t } = useTranslation("admin");
  const { data, isLoading } = useFacultyKpi();

  if (isLoading) {
    return <PageLoadingState />;
  }
  if (!data) return null;
  // The list has one row per student and subject; the card counts people.
  const atRiskStudentCount = new Set(data.atRiskStudents.map((s) => s.studentId)).size;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard label={t("fm.kpiDashboard.activeAssistants")} value={data.totalActiveAssistants} icon={<Users />} />
        <KpiCard label={t("fm.kpiDashboard.activeStudents")}  value={data.totalActiveStudents}   icon={<UserCheck />} />
        <KpiCard label={t("fm.kpiDashboard.subjects")}            value={data.subjectActivity.length} icon={<Book />} />
        <KpiCard label={t("fm.kpiDashboard.atRiskStudents")}  value={atRiskStudentCount}  icon={<WarningTriangle />} />
      </div>

      {data.subjectActivity.length > 0 && (
        <div>
          <div className="mb-2 text-xs font-semibold text-txt-3">
            {t("fm.kpiDashboard.subjectActivityTitle")}
          </div>
          <Surface radius="xl" padding="none" className="overflow-hidden border-border/60 shadow-sm">
          <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead className="tapiz-table-head">
              <tr>
                <th className="py-2 px-3 text-left text-2xs font-semibold text-txt-4">{t("fm.kpiDashboard.colSubject")}</th>
                <th className="py-2 px-3 text-right text-2xs font-semibold text-txt-4">{t("fm.kpiDashboard.colQuizzes")}</th>
                <th className="py-2 px-3 text-right text-2xs font-semibold text-txt-4">{t("fm.kpiDashboard.colPosts")}</th>
              </tr>
            </thead>
            <tbody>
              {data.subjectActivity.map((s) => (
                <tr key={s.subjectId} className="border-b border-border last:border-b-0">
                  <td className="py-2 px-3 text-xs text-txt-1">{s.subjectName}</td>
                  <td className="py-2 px-3 text-right text-xs text-txt-2">{s.activeQuizCount}</td>
                  <td className="py-2 px-3 text-right text-xs text-txt-2">{s.postCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          </Surface>
        </div>
      )}

      {data.atRiskStudents.length > 0 && (
        <div>
          <div className="mb-2 text-xs font-semibold text-txt-3">
            {t("fm.kpiDashboard.atRiskStudentsTitle")}
          </div>
          <div className="space-y-1">
            {data.atRiskStudents.map((s) => (
              <div key={`${s.studentId}-${s.subjectId}`} className="flex items-center justify-between text-sm">
                <span className="text-txt-1">{s.studentName}</span>
                <span className="text-txt-3">{s.subjectName} - {s.absences}/{s.totalSessions} {t("fm.kpiDashboard.absencesSuffix")}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({ label, value, icon }: { label: string; value: number; icon: ReactElement<{ size?: number }> }) {
  return (
    <Surface radius="xl" padding="md" className="relative isolate overflow-hidden border-border/60 shadow-sm">
      <TileDoodle icon={icon} />
      <div className="font-display text-2xl font-bold text-txt-1">{value}</div>
      <div className="mt-1 text-xs font-semibold text-txt-3">{label}</div>
    </Surface>
  );
}
