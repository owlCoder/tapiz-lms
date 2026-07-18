import { useTranslation } from "react-i18next";
import { useFacultyKpi } from "../../hooks/useFacultyAnalytics";

export function FacultyKpiDashboard() {
  const { t } = useTranslation("admin");
  const { data, isLoading } = useFacultyKpi();

  if (isLoading) {
    return <div className="text-sm text-txt-3">{t("fm.kpiDashboard.loading")}</div>;
  }
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-4">
        <KpiCard label={t("fm.kpiDashboard.activeAssistants")} value={data.totalActiveAssistants} />
        <KpiCard label={t("fm.kpiDashboard.activeStudents")}  value={data.totalActiveStudents}   />
        <KpiCard label={t("fm.kpiDashboard.subjects")}            value={data.subjectActivity.length} />
        <KpiCard label={t("fm.kpiDashboard.atRiskStudents")}  value={data.atRiskStudents.length}  />
      </div>

      {data.subjectActivity.length > 0 && (
        <div>
          <div className="mb-2 text-[11px] font-semibold text-txt-3">
            {t("fm.kpiDashboard.subjectActivityTitle")}
          </div>
          <div className="rounded-lg overflow-hidden border border-border bg-ink-200">
          <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-ink-300 border-b border-border">
              <tr>
                <th className="py-2 px-3 text-left text-[11px] font-semibold text-txt-4">{t("fm.kpiDashboard.colSubject")}</th>
                <th className="py-2 px-3 text-right text-[11px] font-semibold text-txt-4">{t("fm.kpiDashboard.colQuizzes")}</th>
                <th className="py-2 px-3 text-right text-[11px] font-semibold text-txt-4">{t("fm.kpiDashboard.colPosts")}</th>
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
          </div>
        </div>
      )}

      {data.atRiskStudents.length > 0 && (
        <div>
          <div className="mb-2 text-[11px] font-semibold text-txt-3">
            {t("fm.kpiDashboard.atRiskStudentsTitle")}
          </div>
          <div className="space-y-1">
            {data.atRiskStudents.map((s) => (
              <div key={`${s.studentId}-${s.subjectId}`} className="flex items-center justify-between text-sm">
                <span className="text-txt-1">{s.studentName}</span>
                <span className="text-txt-3">{s.subjectName} — {s.absences}/{s.totalSessions} {t("fm.kpiDashboard.absencesSuffix")}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-ink-200 p-4">
      <div className="font-display text-2xl font-bold text-txt-1">{value}</div>
      <div className="mt-1 text-[11px] font-semibold text-txt-3">{label}</div>
    </div>
  );
}
