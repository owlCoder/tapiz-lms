import { useMemo, useState } from "react";
import { ArrowUpDown, Surface } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { buildMockStaffWorkload } from "../../models/mockStaffWorkload";

type SortKey = "loadPct" | "students" | "subjects";

export function StaffWorkloadDemo() {
  const { t } = useNamespace("productTour");
  const [staff] = useState(() => buildMockStaffWorkload(t));
  const [sortKey, setSortKey] = useState<SortKey>("loadPct");

  const sorted = useMemo(() => [...staff].sort((a, b) => b[sortKey] - a[sortKey]), [staff, sortKey]);

  const columns: { key: SortKey; label: string }[] = [
    { key: "subjects", label: t("demoLabels.workloadSubjects") },
    { key: "students", label: t("demoLabels.workloadStudents") },
    { key: "loadPct", label: t("demoLabels.workloadLoad") },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-txt-3">{t("demoLabels.sortBy")}</span>
        {columns.map((column) => (
          <button
            key={column.key}
            type="button"
            onClick={() => setSortKey(column.key)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              sortKey === column.key
                ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-primary-300"
                : "border-border/55 bg-ink-200/70 text-txt-3 hover:bg-ink-100/40"
            }`}
          >
            <ArrowUpDown size={12} />
            {column.label}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2">
        {sorted.map((member) => (
          <Surface key={member.id} radius="lg" padding="md" className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-txt-1">
                {member.firstName} {member.lastName}
              </p>
              <p className="truncate text-xs text-txt-4">{member.department}</p>
            </div>

            <div className="flex shrink-0 items-center gap-4 text-xs text-txt-3">
              <span>
                <strong className="block text-sm text-txt-1">{member.subjects}</strong>
                {t("demoLabels.workloadSubjects")}
              </span>
              <span>
                <strong className="block text-sm text-txt-1">{member.students}</strong>
                {t("demoLabels.workloadStudents")}
              </span>
              <span>
                <strong className="block text-sm text-txt-1">{member.sessionsThisWeek}</strong>
                {t("demoLabels.workloadSessions")}
              </span>
            </div>

            <div className="w-full shrink-0 sm:w-40">
              <div className="mb-1 flex items-center justify-between text-xs font-semibold text-txt-3">
                <span>{t("demoLabels.workloadLoad")}</span>
                <span>{member.loadPct}%</span>
              </div>
              <span className="lp-tour-progress-track" aria-hidden="true">
                <span className="lp-tour-progress-fill" style={{ width: `${member.loadPct}%` }} />
              </span>
            </div>
          </Surface>
        ))}
      </div>
    </div>
  );
}
