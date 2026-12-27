import { useTranslation } from "react-i18next";
import { Layers, Panel, Progress } from "@tapizlabs/ui";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { useDepartmentComparison } from "../../hooks/useFacultyAnalytics";

export function DepartmentComparisonPanel() {
  const { t } = useTranslation("admin");
  const { data: all = [], isLoading } = useDepartmentComparison();
  // The row for what belongs to no department only matters when something is in it.
  const data = all.filter((row) => row.departmentId != null || row.subjectCount + row.assistantCount + row.studentCount > 0);

  if (isLoading) return <PageLoadingState size="compact" />;
  if (data.length === 0) return null;

  return (
    <Panel title={t("fm.kpiDashboard.departmentComparisonTitle")} icon={<Layers size={16} />} count={data.length}>
      <ul>
        {data.map((department) => (
          <li key={department.departmentId ?? "unassigned"} className="space-y-2 border-t border-(--tapiz-card-border) px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-txt-1">
                {department.departmentId == null ? t("fm.kpiDashboard.unassigned") : department.departmentName}
              </p>
              <p className="text-xs text-txt-3">
                {t("fm.kpiDashboard.subjectCount", { count: department.subjectCount })} · {t("fm.kpiDashboard.assistantCount", { count: department.assistantCount })} · {t("fm.kpiDashboard.studentCount", { count: department.studentCount })}
              </p>
            </div>
            {department.avgAttendanceRate != null && <Progress label={t("fm.kpiDashboard.colAvgAttendance")} value={department.avgAttendanceRate} showValue />}
            {department.avgGrade != null && <Progress label={t("fm.kpiDashboard.colAvgGrade")} value={department.avgGrade} showValue />}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
