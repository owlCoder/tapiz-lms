import { useMemo, useState } from "react";
import { AuditLogList } from "../../../audit/components/AuditLogList";
import { useNamespace } from "../../../../i18n/useNamespace";
import { buildMockAuditEntries } from "../../models/mockAuditEntries";
import { Briefcase, GraduationCap, Rows3, Shield } from "@tapizlabs/ui";

const ROLE_FILTERS = ["all", "superAdmin", "facultyManager", "assistant"] as const;
const ROLE_ICONS = {
  all: <Rows3 size={14} />,
  superAdmin: <Shield size={14} />,
  facultyManager: <Briefcase size={14} />,
  assistant: <GraduationCap size={14} />,
};

export function AuditTrailDemo() {
  const { t } = useNamespace(["productTour", "audit", "common"]);
  const [entries] = useState(buildMockAuditEntries);
  const [role, setRole] = useState<(typeof ROLE_FILTERS)[number]>("all");

  const filtered = useMemo(
    () => (role === "all" ? entries : entries.filter((entry) => entry.actorRole === role)),
    [entries, role],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-txt-3">{t("demoLabels.filterByRole")}</span>
        {ROLE_FILTERS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setRole(id)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              role === id
                ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-primary-300"
                : "border-border/55 bg-ink-200/70 text-txt-3 hover:bg-ink-100/40"
            }`}
          >
            {ROLE_ICONS[id]}
            {t(`demoLabels.roleFilters.${id}`)}
          </button>
        ))}
      </div>

      <AuditLogList entries={filtered} isLoading={false} />
    </div>
  );
}
