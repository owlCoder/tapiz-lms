import { useTranslation } from "react-i18next";
import { Surface } from "@tapizlabs/ui";
import { useAssistantWorkload } from "../../hooks/useFacultyAnalytics";

export function AssistantWorkloadTable() {
  const { t } = useTranslation("admin");
  const { data = [], isLoading } = useAssistantWorkload();

  if (isLoading) {
    return <div className="text-sm text-txt-3">{t("fm.kpiDashboard.loading")}</div>;
  }
  if (data.length === 0) return null;

  return (
    <div>
      <div className="mb-2 text-xs font-semibold text-txt-3">
        {t("fm.kpiDashboard.workloadTitle")}
      </div>
      <Surface radius="xl" padding="none" className="overflow-hidden border-border/60 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-ink-300 border-b border-border">
              <tr>
                <th className="py-2 px-3 text-left text-[11px] font-semibold text-txt-4">{t("fm.kpiDashboard.colAssistant")}</th>
                <th className="py-2 px-3 text-right text-[11px] font-semibold text-txt-4">{t("fm.kpiDashboard.colSubjects")}</th>
                <th className="py-2 px-3 text-right text-[11px] font-semibold text-txt-4">{t("fm.kpiDashboard.colSessions")}</th>
                <th className="py-2 px-3 text-right text-[11px] font-semibold text-txt-4">{t("fm.kpiDashboard.colStudents")}</th>
              </tr>
            </thead>
            <tbody>
              {data.map((a) => (
                <tr key={a.assistantId} className="border-b border-border last:border-b-0">
                  <td className="py-2 px-3 text-xs text-txt-1">{a.firstName} {a.lastName}</td>
                  <td className="py-2 px-3 text-right text-xs text-txt-2">{a.subjectCount}</td>
                  <td className="py-2 px-3 text-right text-xs text-txt-2">{a.sessionCount}</td>
                  <td className="py-2 px-3 text-right text-xs text-txt-2">{a.studentCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Surface>
    </div>
  );
}
