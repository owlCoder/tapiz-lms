import { EmptyState, Grid, Panel } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import type { FMDepartment } from "./types";

interface DepartmentListProps {
  departments: FMDepartment[];
  /** Active students by department id. */
  students: Map<number, number>;
  selectedId: number | null;
  loading: boolean;
  onSelect: (departmentId: number) => void;
}

/** Every department of the faculty, as the way into one of them. */
export function DepartmentList({ departments, students, selectedId, loading, onSelect }: DepartmentListProps) {
  const { t } = useNamespace("admin");

  return (
    <Panel title={t("departments.sectionDepts")} icon={<Grid size={16} />} count={departments.length}>
      {loading ? (
        <PageLoadingState size="compact" />
      ) : departments.length === 0 ? (
        <div className="border-t border-(--tapiz-card-border)">
          <EmptyState size="compact" surface={false} icon={<Grid size={20} />} title={t("departments.emptyDepts")} description={t("departments.emptyDeptsHint")} />
        </div>
      ) : (
        <ul>
          {departments.map((department) => (
            <li key={department.id} className="border-t border-(--tapiz-card-border)">
              <button
                type="button"
                aria-current={selectedId === department.id ? "true" : undefined}
                onClick={() => onSelect(department.id)}
                className={`flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left ${selectedId === department.id ? "bg-(--tapiz-selected-soft)" : "hover:bg-(--tapiz-bg-surface-muted)"}`}
              >
                <span aria-hidden="true" className="grid h-9 min-w-9 max-w-20 shrink-0 place-items-center overflow-hidden whitespace-nowrap rounded-lg bg-(--tapiz-bg-surface-muted) px-1.5 text-3xs font-bold text-txt-2">
                  {department.shortName ?? <Grid size={15} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-txt-1">{department.name}</span>
                  <span className="block truncate text-xs text-txt-3">{t("fm.kpiDashboard.studentCount", { count: students.get(department.id) ?? 0 })}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
