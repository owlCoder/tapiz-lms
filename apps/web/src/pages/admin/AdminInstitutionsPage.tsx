import { useState } from "react";
import { ArrowLeft, Button, EmptyState, Plus, University as UniversityIcon } from "@tapizlabs/ui";
import {
  FacultyLogoDialog,
  FacultyStructure,
  InstitutionConfirmDialog,
  InstitutionFormDialog,
  UniversityPanel,
  useAllFaculties,
  useInstitutionManagement,
  useUniversities,
  type Faculty,
} from "../../features/admin";
import { useNamespace } from "../../i18n/useNamespace";
import { ScreenTitle } from "../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../shared/components/ui/skeleton/PageLoadingState";
import { useToast } from "../../shared/hooks/useToast";
import { useApiError } from "../../shared/hooks/useApiError";

export default function AdminInstitutionsPage() {
  const { t } = useNamespace("admin");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const management = useInstitutionManagement((error) => showToast(resolveApiError(error, t("shared.errors.deleteError")), false));
  const { data: universities = [], isLoading } = useUniversities();
  const [faculty, setFaculty] = useState<Faculty | null>(null);
  const { data: faculties = [] } = useAllFaculties();
  // A wide screen shows the first faculty until another is picked, so the page never opens half empty.
  const shown = faculty ?? faculties[0] ?? null;
  const [logoFaculty, setLogoFaculty] = useState<Faculty | null>(null);
  const actions = { openDialog: management.openDialog, confirm: management.confirm, editLogo: setLogoFaculty };
  const addUniversity = () => management.openDialog({ type: "createUniversity" });

  return (
    <div className="space-y-4">
      <ScreenTitle title={t("institutions.title")} subtitle={t("institutions.subtitle")}>
        <Button icon={<Plus size={14} />} onClick={addUniversity}>{t("universities.toggleOpen")}</Button>
      </ScreenTitle>

      {isLoading ? (
        <PageLoadingState />
      ) : universities.length === 0 ? (
        <EmptyState
          icon={<UniversityIcon size={24} />}
          title={t("universities.empty")}
          description={t("universities.emptyHint")}
          action={<Button icon={<Plus size={14} />} onClick={addUniversity}>{t("universities.toggleOpen")}</Button>}
        />
      ) : (
        // On a phone the chosen faculty takes over the screen; wide screens keep both columns.
        <div className="grid items-start gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
          <div data-help="table" className={`space-y-4 ${faculty ? "hidden lg:block" : ""}`}>
            {universities.map((university) => (
              <UniversityPanel
                key={university.id}
                university={university}
                selectedFacultyId={shown?.id ?? null}
                onSelectFaculty={setFaculty}
                actions={actions}
              />
            ))}
          </div>

          {shown ? (
            <div className={`space-y-3 ${faculty ? "" : "hidden lg:block"}`}>
              <div className="flex items-center gap-2">
                <span className="lg:hidden">
                  <Button variant="secondary" size="sm" icon={<ArrowLeft size={14} />} onClick={() => setFaculty(null)}>
                    {t("institutions.back")}
                  </Button>
                </span>
                <h2 className="min-w-0 truncate text-sm font-semibold text-txt-1">{shown.name}</h2>
              </div>
              <FacultyStructure key={shown.id} faculty={shown} actions={actions} />
            </div>
          ) : (
            <div className="hidden lg:block">
              <EmptyState icon={<UniversityIcon size={24} />} title={t("institutions.pickTitle")} description={t("institutions.pickHint")} />
            </div>
          )}
        </div>
      )}

      {management.dialog && (
        <InstitutionFormDialog
          dialog={management.dialog}
          form={management.form}
          onChange={management.setForm}
          saving={management.saving}
          failed={management.saveFailed}
          onSubmit={management.submit}
          onClose={management.closeDialog}
        />
      )}
      {logoFaculty && <FacultyLogoDialog faculty={logoFaculty} onClose={() => setLogoFaculty(null)} />}
      {management.confirmTarget && (
        <InstitutionConfirmDialog
          target={management.confirmTarget}
          loading={management.confirming}
          onConfirm={management.runConfirm}
          onCancel={management.cancelConfirm}
        />
      )}
    </div>
  );
}
