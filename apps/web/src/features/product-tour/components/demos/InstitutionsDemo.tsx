import { useMemo, useState } from "react";
import { Badge, Search, University } from "@tapizlabs/ui";
import { PlanBadge } from "../../../admin/components/PlanBadge";
import { useNamespace } from "../../../../i18n/useNamespace";
import { buildMockAdminFaculties } from "../../models/mockAdminInstitutions";

export function InstitutionsDemo() {
  const { t } = useNamespace(["productTour", "admin"]);
  const [faculties] = useState(() => buildMockAdminFaculties(t));
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return faculties;
    return faculties.filter(
      (faculty) => faculty.name.toLowerCase().includes(needle) || faculty.university.toLowerCase().includes(needle),
    );
  }, [faculties, query]);

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-txt-4" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("demoLabels.searchInstitutions")}
          className="w-full rounded-xl border border-border/60 bg-ink-200/80 py-2.5 pl-9 pr-3 text-sm text-txt-1 placeholder:text-txt-4 focus:border-primary-300/40 focus:outline-none"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-border/50 bg-ink-200/60 p-6 text-center text-sm text-txt-3">
          {t("demoLabels.noInstitutions")}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map((faculty) => (
            <div
              key={faculty.id}
              className="flex flex-col gap-3 rounded-xl border border-border/55 bg-ink-200/80 p-4 sm:flex-row sm:items-center"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8 text-primary-300">
                <University size={17} />
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-txt-1">{faculty.name}</p>
                <p className="truncate text-xs text-txt-4">{faculty.university}</p>
              </div>

              <div className="flex shrink-0 items-center gap-4 text-xs text-txt-3">
                <span>
                  <strong className="block text-sm text-txt-1">{faculty.departments}</strong>
                  {t("demoLabels.institutionDepartments")}
                </span>
                <span>
                  <strong className="block text-sm text-txt-1">{faculty.managers}</strong>
                  {t("demoLabels.institutionManagers")}
                </span>
                <span>
                  <strong className="block text-sm text-txt-1">{faculty.students}</strong>
                  {t("demoLabels.institutionStudents")}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <PlanBadge plan={faculty.plan} />
                <Badge variant={faculty.isActive ? "success" : "muted"}>
                  {faculty.isActive ? t("demoLabels.statusActive") : t("demoLabels.statusPaused")}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
