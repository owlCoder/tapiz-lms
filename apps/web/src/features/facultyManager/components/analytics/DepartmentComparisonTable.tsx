import { useTranslation } from "react-i18next";
import { Surface } from "@tapizlabs/ui";
import { useDepartmentComparison } from "../../hooks/useFacultyAnalytics";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";

export function DepartmentComparisonTable() {
  const { t } = useTranslation("admin");
  const { data = [], isLoading } = useDepartmentComparison();

  if (isLoading) {
    return <PageLoadingState />;
  }
  if (data.length === 0) return null;

  return (
    <div>
      <div className="mb-2 text-xs font-semibold text-txt-3">
        {t("fm.kpiDashboard.departmentComparisonTitle")}
      </div>
      <Surface radius="xl" padding="none" className="overflow-hidden border-border/60 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-ink-300 border-b border-border">
              <tr>
                <th className="py-2 px-3 text-left text-2xs font-semibold text-txt-4">{t("fm.kpiDashboard.colDepartment")}</th>
                <th className="py-2 px-3 text-right text-2xs font-semibold text-txt-4">{t("fm.kpiDashboard.colSubjects")}</th>
                <th className="py-2 px-3 text-right text-2xs font-semibold text-txt-4">{t("fm.kpiDashboard.colAssistants")}</th>
                <th className="py-2 px-3 text-right text-2xs font-semibold text-txt-4">{t("fm.kpiDashboard.colStudents")}</th>
                <th className="py-2 px-3 text-right text-2xs font-semibold text-txt-4">{t("fm.kpiDashboard.colAvgAttendance")}</th>
                <th className="py-2 px-3 text-right text-2xs font-semibold text-txt-4">{t("fm.kpiDashboard.colAvgGrade")}</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.departmentId ?? "unassigned"} className="border-b border-border last:border-b-0">
                  <td className="py-2 px-3 text-xs text-txt-1">
                    {d.departmentId == null ? t("fm.kpiDashboard.unassigned") : d.departmentName}
                  </td>
                  <td className="py-2 px-3 text-right text-xs text-txt-2">{d.subjectCount}</td>
                  <td className="py-2 px-3 text-right text-xs text-txt-2">{d.assistantCount}</td>
                  <td className="py-2 px-3 text-right text-xs text-txt-2">{d.studentCount}</td>
                  <td className="py-2 px-3 text-right text-xs text-txt-2">
                    {d.avgAttendanceRate == null ? t("fm.kpiDashboard.noData") : `${Math.round(d.avgAttendanceRate)}%`}
                  </td>
                  <td className="py-2 px-3 text-right text-xs text-txt-2">
                    {d.avgGrade == null ? t("fm.kpiDashboard.noData") : `${Math.round(d.avgGrade)}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Surface>
    </div>
  );
}
