import { PageLoadingState } from "@/shared/components/ui/skeleton/PageLoadingState";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Accordion, Ban, Button, Check, ConfirmDialog, Edit, Gear, Image, Layers, Plus, RefreshCw, SidePanel, Trash, type AccordionItem, X } from "@tapizlabs/ui";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { SectionHeader } from "../../features/dashboard";
import { useNamespace } from "../../i18n/useNamespace";
import { StatusBadge } from "../../shared/components/ui/feedback/StatusBadge";
import {
  adminService, InfoBanner, PlanBadge, DepartmentCard, ChairCard,
  type Department, type Chair, type Faculty, type University, useUniversities, useFacultiesByUniversity,
} from "../../features/admin";
import { TableEmptyState } from "../../shared/components/shared/TableEmptyState";
import { InstitutionPanelContent } from "./InstitutionPanelContent";

import { useInstitutionManagement, type DepartmentActions, type FacultyActions } from "./useInstitutionManagement";

function FacultyCardHeader({ f }: { f: Faculty }) {
  const { t } = useNamespace("admin");
  return (
    <span className="flex flex-wrap items-center gap-3">
      <span className="font-semibold text-txt-1">{f.shortName} - {f.name}</span>
      <PlanBadge plan={f.plan} />
      {f.licenseActive && <StatusBadge variant="active" label={t("shared.status.licenseActive")} />}
    </span>
  );
}

function FacultyCardActions({ f, actions }: { f: Faculty; actions: FacultyActions }) {
  const { t } = useNamespace("admin");
  return (
    <>
      <Button variant="outline-secondary" size="xs" icon={<Edit size={11} />} onClick={() => actions.onEditFaculty(f)}>{t("shared.actions.edit")}</Button>
      <Button variant="outline-secondary" size="xs" icon={<Gear size={11} />} onClick={() => actions.onLicenseFaculty(f)}>{t("shared.actions.license")}</Button>
      <Button variant="outline-secondary" size="xs" icon={<Image size={11} />} onClick={() => actions.onLogoFaculty(f)}>{t("shared.actions.logo")}</Button>
      <Button variant="outline-danger" size="xs" icon={<Trash size={11} />} onClick={() => actions.onDeleteFaculty(f)}>{t("shared.actions.delete")}</Button>
    </>
  );
}

function FacultyDepartmentsPanel({ facultyId, actions }: { facultyId: number; actions: DepartmentActions }) {
  const { t } = useNamespace("admin");
  const [selectedDeptId, setSelectedDeptId] = useState<number | null>(null);

  const { data: departments = [], isLoading: loadingDept } = useQuery<Department[]>({
    queryKey: ["admin", "departments", facultyId],
    queryFn: () => adminService.getDepartmentsByFaculty(facultyId).then((r) => r.data),
  });

  const { data: chairs = [], isLoading: loadingChairs } = useQuery<Chair[]>({
    queryKey: ["admin", "chairs", selectedDeptId],
    queryFn: () => adminService.getChairsByDepartment(selectedDeptId!).then((r) => r.data),
    enabled: selectedDeptId != null,
  });

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <SectionHeader title={t("departments.sectionDepts")} />
          <Button variant="primary" size="xs" icon={<Plus size={12} />} onClick={() => actions.openNewDept(facultyId)}>{t("departments.newDept")}</Button>
        </div>

        {loadingDept ? (
          <PageLoadingState />
        ) : departments.length === 0 ? (
          <TableEmptyState size="compact" glyph="building" message={t("departments.emptyDepts")} />
        ) : (
          <div className="space-y-2">
            {departments.map((d) => (
              <DepartmentCard
                key={d.id} d={d}
                isSelected={selectedDeptId === d.id}
                onSelect={() => setSelectedDeptId(d.id === selectedDeptId ? null : d.id)}
                onEdit={actions.openEditDept}
                onArchive={(item) => actions.setArchiveTarget({ kind: "dept", item })}
              />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <SectionHeader title={selectedDeptId ? t("departments.sectionChairs") : t("departments.sectionSelectDept")} />
          {selectedDeptId && (
            <Button variant="primary" size="xs" icon={<Plus size={12} />} onClick={() => actions.openNewChair(selectedDeptId)}>{t("departments.newChair")}</Button>
          )}
        </div>

        {!selectedDeptId ? (
          <TableEmptyState size="compact" glyph="building" message={t("departments.emptyChairs")} />
        ) : loadingChairs ? (
          <PageLoadingState />
        ) : chairs.length === 0 ? (
          <TableEmptyState size="compact" glyph="building" message={t("departments.emptyChairsNone")} />
        ) : (
          <div className="space-y-2">
            {chairs.map((ch) => (
              <ChairCard
                key={ch.id} ch={ch}
                onEdit={actions.openEditChair}
                onArchive={(item) => actions.setArchiveTarget({ kind: "chair", item })}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function UniversityFacultiesAccordion({ university, facultyActions, departmentActions }: { university: University; facultyActions: FacultyActions; departmentActions: DepartmentActions }) {
  const { t } = useNamespace("admin");
  const { data: faculties = [], isLoading } = useFacultiesByUniversity(university.id);
  const [openFacultyIds, setOpenFacultyIds] = useState<string[]>([]);

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button variant="primary" size="sm" icon={<Plus size={13} />} onClick={() => facultyActions.onCreateFaculty(university.id)}>
          {t("faculties.toggleOpen")}
        </Button>
      </div>

      {isLoading ? (
        <PageLoadingState size="compact" />
      ) : faculties.length === 0 ? (
        <TableEmptyState size="compact" glyph="building" message={t("faculties.empty")} />
      ) : (
        <Accordion
          items={faculties.map((f: Faculty) => ({
            id: String(f.id),
            title: <FacultyCardHeader f={f} />,
            actions: <FacultyCardActions f={f} actions={facultyActions} />,
            content: <FacultyDepartmentsPanel facultyId={f.id} actions={departmentActions} />,
          }))}
          openIds={openFacultyIds}
          onToggle={(id) => setOpenFacultyIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))}
        />
      )}
    </div>
  );
}

function UniversityCardHeader({ u }: { u: University }) {
  const { t } = useNamespace("admin");
  return (
    <span className="flex flex-wrap items-center gap-3">
      <span className="font-semibold text-txt-1">{u.shortName} - {u.name}</span>
      <PlanBadge plan={u.plan} />
      {u.licenseActive && <StatusBadge variant="active" label={t("shared.status.licenseActive")} />}
    </span>
  );
}

function UniversityCardActions({ u, onEdit, onLicense, onDelete }: { u: University; onEdit: (u: University) => void; onLicense: (u: University) => void; onDelete: (u: University) => void }) {
  const { t } = useNamespace("admin");
  return (
    <>
      <Button variant="outline-secondary" size="xs" icon={<Edit size={11} />} onClick={() => onEdit(u)}>{t("shared.actions.edit")}</Button>
      <Button variant="outline-secondary" size="xs" icon={<Gear size={11} />} onClick={() => onLicense(u)}>{t("shared.actions.license")}</Button>
      <Button variant="outline-danger" size="xs" icon={<Trash size={11} />} onClick={() => onDelete(u)}>{t("shared.actions.delete")}</Button>
    </>
  );
}

export default function AdminInstitutionsPage() {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const {
    openUniversityIds, toggleUniversity,
    panel, closePanel,
    univForm, setUnivForm,
    facForm, setFacForm,
    licForm, setLicForm,
    deptForm, setDeptForm,
    deleteUniversityTarget, setDeleteUniversityTarget,
    deleteFacultyTarget, setDeleteFacultyTarget,
    archiveTarget, setArchiveTarget,
    deleteUniversityMutation, deleteFacultyMutation,
    archiveDeptMutation, archiveChairMutation,
    facultyActions, departmentActions,
    openCreateUniversity, openEditUniversity, openLicenseUniversity,
    savePanel, savePending, saveError,
  } = useInstitutionManagement();

  const { data: universities = [], isLoading: loadingUniversities } = useUniversities();

  const isUniversityForm = panel?.type === "createUniversity" || panel?.type === "editUniversity";
  const isUniversityLicense = panel?.type === "licenseUniversity";
  const isFacultyForm = panel?.type === "createFaculty" || panel?.type === "editFaculty";
  const isFacultyLicense = panel?.type === "licenseFaculty";
  const isFacultyLogo = panel?.type === "logoFaculty";
  const isDeptForm = panel?.type === "newDept" || panel?.type === "editDept" || panel?.type === "newChair" || panel?.type === "editChair";
  const isLicenseForm = isUniversityLicense || isFacultyLicense;

  const panelTitle = (() => {
    switch (panel?.type) {
      case "createUniversity": return t("shared.forms.newUniversity");
      case "editUniversity": return panel.u.name;
      case "licenseUniversity": return t("shared.actions.license");
      case "createFaculty": return t("faculties.toggleOpen");
      case "editFaculty": return panel.f.name;
      case "licenseFaculty": return t("shared.actions.license");
      case "logoFaculty": return t("faculties.logo.section");
      case "newDept": return t("departments.formNewDept");
      case "editDept": return t("departments.formEditDept", { name: panel.item.name });
      case "newChair": return t("departments.formNewChair");
      case "editChair": return t("departments.formEditChair", { name: panel.item.name });
      default: return "";
    }
  })();

  const archiveLabel = archiveTarget?.item.isActive ? t("shared.actions.deactivate") : t("shared.actions.activate");

  const universityItems: AccordionItem[] = universities.map((u) => ({
    id: String(u.id),
    title: <UniversityCardHeader u={u} />,
    actions: <UniversityCardActions u={u} onEdit={openEditUniversity} onLicense={openLicenseUniversity} onDelete={setDeleteUniversityTarget} />,
    content: <UniversityFacultiesAccordion university={u} facultyActions={facultyActions} departmentActions={departmentActions} />,
  }));

  return (
    <>
      <div className="space-y-5">
        <PageHeader
          icon={<Layers size={18} />}
          title={t("institutions.title")}
          subtitle={t("institutions.subtitle")}
          actions={
            <Button variant="primary" icon={<Plus size={14} />} onClick={openCreateUniversity}>
              {t("universities.toggleOpen")}
            </Button>
          }
          aside={<InfoBanner text={t("institutions.info")} />}
        />

        <section>
          <SectionHeader title={t("institutions.section")} />
          <div className="mt-4">
            {loadingUniversities && <PageLoadingState size="compact" />}
            {!loadingUniversities && universities.length === 0 && (
              <TableEmptyState size="compact" glyph="building" message={t("universities.empty")} />
            )}
            {!loadingUniversities && universities.length > 0 && (
              <Accordion
                items={universityItems}
                openIds={openUniversityIds}
                onToggle={toggleUniversity}
              />
            )}
          </div>
        </section>
      </div>

      <SidePanel
        isOpen={panel !== null}
        onClose={closePanel}
        title={panelTitle}
        subtitle={t("institutions.section")}
        icon={<Layers size={18} />}
        closeLabel={tc("common.cancel")}
        showCloseButton={isFacultyLogo}
        footer={
          isFacultyLogo ? undefined : (
            <div className="flex gap-2">
              <Button fullWidth icon={<Check size={14} />} onClick={savePanel} loading={savePending}>
                {tc("common.save")}
              </Button>
              <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={closePanel}>
                {tc("common.cancel")}
              </Button>
            </div>
          )
        }
      >
        <InstitutionPanelContent
          panel={panel}
          isUniversityForm={isUniversityForm}
          isFacultyForm={isFacultyForm}
          isLicenseForm={isLicenseForm}
          isFacultyLogo={isFacultyLogo}
          isDeptForm={isDeptForm}
          univForm={univForm}
          setUnivForm={setUnivForm}
          facForm={facForm}
          setFacForm={setFacForm}
          licForm={licForm}
          setLicForm={setLicForm}
          deptForm={deptForm}
          setDeptForm={setDeptForm}
          saveError={saveError}
          onClose={closePanel}
          t={t}
        />
      </SidePanel>

      {deleteUniversityTarget && (
        <ConfirmDialog
          title={t("universities.confirm.deleteTitle", { name: deleteUniversityTarget.name })}
          description={t("universities.confirm.deleteDesc")}
          confirmLabel={t("universities.confirm.delete")} danger
          icon={<Trash size={16} />}
          loading={deleteUniversityMutation.isPending}
          onConfirm={() => deleteUniversityMutation.mutate(deleteUniversityTarget.id)}
          onCancel={() => setDeleteUniversityTarget(null)}
        />
      )}

      {deleteFacultyTarget && (
        <ConfirmDialog
          title={t("faculties.confirm.deleteTitle", { name: deleteFacultyTarget.name })}
          description={t("faculties.confirm.deleteDesc")}
          confirmLabel={t("faculties.confirm.deleteLabel")} danger
          icon={<Trash size={16} />}
          loading={deleteFacultyMutation.isPending}
          onConfirm={() => deleteFacultyMutation.mutate(deleteFacultyTarget.id)}
          onCancel={() => setDeleteFacultyTarget(null)}
        />
      )}

      {archiveTarget && (
        <ConfirmDialog
          title={archiveTarget.item.isActive ? t("departments.confirm.archiveTitle", { name: archiveTarget.item.name }) : t("departments.confirm.restoreTitle", { name: archiveTarget.item.name })}
          description={t("shared.errors.deleteDataLost")}
          confirmLabel={archiveLabel}
          danger={archiveTarget.item.isActive}
          icon={archiveTarget.item.isActive ? <Ban size={16} /> : <RefreshCw size={16} />}
          loading={archiveDeptMutation.isPending || archiveChairMutation.isPending}
          onConfirm={() => {
            const newActive = !archiveTarget.item.isActive;
            if (archiveTarget.kind === "dept") {
              archiveDeptMutation.mutate({ id: archiveTarget.item.id, isActive: newActive });
            } else {
              archiveChairMutation.mutate({ id: archiveTarget.item.id, isActive: newActive });
            }
          }}
          onCancel={() => setArchiveTarget(null)}
        />
      )}
    </>
  );
}
