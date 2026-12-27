import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { useFacultyKpi } from "../../hooks/useFacultyAnalytics";
import { AtRiskPanel } from "../analytics/AtRiskPanel";
import { DepartmentComparisonPanel } from "../analytics/DepartmentComparisonPanel";
import { SubjectActivityPanel } from "../analytics/SubjectActivityPanel";
import { WorkloadPanel } from "../analytics/WorkloadPanel";

/**
 * Who needs help, who carries the teaching and how the departments compare, side by side.
 * The last column also holds whatever the page puts under the departments.
 */
export function FacultyColumns({ children }: { children: React.ReactNode }) {
  const { data, isLoading } = useFacultyKpi();

  return (
    <div className="grid items-start gap-3 lg:grid-cols-2 xl:grid-cols-3">
      <div data-help="risk" className="grid min-w-0 gap-3">
        {isLoading ? <PageLoadingState size="compact" /> : data ? <AtRiskPanel rows={data.atRiskStudents} /> : null}
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <WorkloadPanel />
        {data ? <SubjectActivityPanel subjects={data.subjectActivity} /> : null}
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <DepartmentComparisonPanel />
        {children}
      </div>
    </div>
  );
}
