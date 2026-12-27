import { EmptyState, Panel, University } from "@tapizlabs/ui";
import { Link } from "react-router-dom";
import { adminRoutes } from "../../../../app/routing/routeCatalog";
import { useNamespace } from "../../../../i18n/useNamespace";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { useAllFaculties } from "../../hooks/useAllFaculties";
import { useUniversities } from "../../hooks/useUniversities";

/** Each university with its faculties, the shape of what the administrator looks after. */
export function InstitutionSummaryPanel() {
  const { t } = useNamespace("dashboard");
  const { data: universities = [], isLoading } = useUniversities();
  const { data: faculties = [] } = useAllFaculties();

  return (
    <Panel title={t("admin.modules.institutions")} icon={<University size={16} />} count={universities.length}>
      {isLoading ? <PageLoadingState size="compact" /> : universities.length === 0 ? (
        <div className="border-t border-(--tapiz-card-border)">
          <EmptyState size="compact" surface={false} icon={<University size={20} />} title={t("admin.overview.noInstitutions")} description={t("admin.overview.noInstitutionsHint")} />
        </div>
      ) : (
        <ul>
          {universities.map((university) => {
            const own = faculties.filter((faculty) => faculty.universityId === university.id);
            return (
              <li key={university.id} className="border-t border-(--tapiz-card-border) px-4 py-3">
                <Link to={adminRoutes.institutions} className="block text-sm font-semibold text-txt-1 hover:underline">{university.name}</Link>
                <p className="mt-1 flex flex-wrap gap-1.5">
                  {own.map((faculty) => <span key={faculty.id} title={faculty.name} className="rounded-md bg-(--tapiz-bg-surface-muted) px-2 py-0.5 text-xs font-semibold text-txt-2">{faculty.shortName}</span>)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
