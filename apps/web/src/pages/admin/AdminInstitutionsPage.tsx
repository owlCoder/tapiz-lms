import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Accordion, Ban, Button, Check, ConfirmDialog, Edit, FormError, Gear, Image, Layers, Plus, RefreshCw, Select, SidePanel, Skeleton, Trash, type AccordionItem, X } from "@tapizlabs/ui";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { SectionHeader } from "../../features/dashboard";
import { useNamespace } from "../../i18n/useNamespace";
import { StatusBadge } from "../../shared/components/ui/feedback/StatusBadge";
import {
  adminService, InfoBanner, Field, adminInputClass as iS, PlanBadge, DepartmentCard, ChairCard, FacultyLogoFormCell,
  type Department, type Chair, type Faculty, type University, useUniversities, useFacultiesByUniversity,
} from "../../features/admin";
import { PLAN_TYPES } from "../../features/plan/planConfig";

type ArchiveTarget = { kind: "dept"; item: Department } | { kind: "chair"; item: Chair } | null;
type PanelMode =
  | { type: "createUniversity" }
  | { type: "editUniversity"; u: University }
  | { type: "licenseUniversity"; u: University }
  | { type: "createFaculty"; universityId: number }
  | { type: "editFaculty"; f: Faculty }
  | { type: "licenseFaculty"; f: Faculty }
  | { type: "logoFaculty"; f: Faculty }
  | { type: "newDept"; facultyId: number }
  | { type: "editDept"; item: Department }
  | { type: "newChair"; departmentId: number }
  | { type: "editChair"; item: Chair }
  | null;

interface FacultyActions {
  onCreateFaculty: (universityId: number) => void;
  onEditFaculty: (f: Faculty) => void;
  onLicenseFaculty: (f: Faculty) => void;
  onLogoFaculty: (f: Faculty) => void;
  onDeleteFaculty: (f: Faculty) => void;
}

interface DepartmentActions {
  openNewDept: (facultyId: number) => void;
  openEditDept: (d: Department) => void;
  openNewChair: (departmentId: number) => void;
  openEditChair: (ch: Chair) => void;
  setArchiveTarget: (t: ArchiveTarget) => void;
}

function FacultyCardHeader({ f, actions }: { f: Faculty; actions: FacultyActions }) {
  const { t } = useNamespace("admin");
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="font-semibold text-txt-1">{f.shortName} - {f.name}</span>
      <PlanBadge plan={f.plan} />
      {f.licenseActive && <StatusBadge variant="active" label={t("shared.status.licenseActive")} />}
      <span className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
        <Button variant="outline-secondary" size="xs" icon={<Edit size={11} />} onClick={() => actions.onEditFaculty(f)}>{t("shared.actions.edit")}</Button>
        <Button variant="outline-secondary" size="xs" icon={<Gear size={11} />} onClick={() => actions.onLicenseFaculty(f)}>{t("shared.actions.license")}</Button>
        <Button variant="outline-secondary" size="xs" icon={<Image size={11} />} onClick={() => actions.onLogoFaculty(f)}>Logo</Button>
        <Button variant="outline-danger" size="xs" icon={<Trash size={11} />} onClick={() => actions.onDeleteFaculty(f)}>{t("shared.actions.delete")}</Button>
      </span>
    </div>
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
          <SectionHeader num="01" title={t("departments.sectionDepts")} />
          <Button variant="primary" size="xs" icon={<Plus size={12} />} onClick={() => actions.openNewDept(facultyId)}>{t("departments.newDept")}</Button>
        </div>

        {loadingDept ? (
          <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
        ) : departments.length === 0 ? (
          <div className="rounded-lg border border-border px-4 py-8 text-center text-txt-4 text-sm bg-ink-200">{t("departments.emptyDepts")}</div>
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
          <SectionHeader num="02" title={selectedDeptId ? t("departments.sectionChairs") : t("departments.sectionSelectDept")} />
          {selectedDeptId && (
            <Button variant="primary" size="xs" icon={<Plus size={12} />} onClick={() => actions.openNewChair(selectedDeptId)}>{t("departments.newChair")}</Button>
          )}
        </div>

        {!selectedDeptId ? (
          <div className="rounded-lg border border-border bg-ink-200 px-4 py-10 text-center text-txt-4 text-sm">{t("departments.emptyChairs")}</div>
        ) : loadingChairs ? (
          <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
        ) : chairs.length === 0 ? (
          <div className="rounded-lg border border-border bg-ink-200 px-4 py-8 text-center text-txt-4 text-sm">{t("departments.emptyChairsNone")}</div>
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
        <Skeleton className="h-16 w-full" />
      ) : faculties.length === 0 ? (
        <p className="rounded-lg border border-border bg-ink-200 px-4 py-10 text-center text-sm text-txt-4">{t("faculties.empty")}</p>
      ) : (
        <Accordion
          items={faculties.map((f: Faculty) => ({
            id: String(f.id),
            title: <FacultyCardHeader f={f} actions={facultyActions} />,
            content: <FacultyDepartmentsPanel facultyId={f.id} actions={departmentActions} />,
          }))}
          openIds={openFacultyIds}
          onToggle={(id) => setOpenFacultyIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))}
        />
      )}
    </div>
  );
}

function UniversityCardHeader({ u, onEdit, onLicense, onDelete }: { u: University; onEdit: (u: University) => void; onLicense: (u: University) => void; onDelete: (u: University) => void }) {
  const { t } = useNamespace("admin");
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="font-semibold text-txt-1">{u.shortName} - {u.name}</span>
      <PlanBadge plan={u.plan} />
      {u.licenseActive && <StatusBadge variant="active" label={t("shared.status.licenseActive")} />}
      <span className="flex gap-1.5" onClick={(e) => e.stopPropagation()}>
        <Button variant="outline-secondary" size="xs" icon={<Edit size={11} />} onClick={() => onEdit(u)}>{t("shared.actions.edit")}</Button>
        <Button variant="outline-secondary" size="xs" icon={<Gear size={11} />} onClick={() => onLicense(u)}>{t("shared.actions.license")}</Button>
        <Button variant="outline-danger" size="xs" icon={<Trash size={11} />} onClick={() => onDelete(u)}>{t("shared.actions.delete")}</Button>
      </span>
    </div>
  );
}

export default function AdminInstitutionsPage() {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const qc = useQueryClient();
  const [openUniversityIds, setOpenUniversityIds] = useState<string[]>([]);
  const [panel, setPanel] = useState<PanelMode>(null);
  const [univForm, setUnivForm] = useState({ name: "", shortName: "", city: "" });
  const [facForm, setFacForm] = useState({ name: "", shortName: "" });
  const [licForm, setLicForm] = useState({ plan: "pro", licenseActive: false, licenseExpiresAt: "" });
  const [deptForm, setDeptForm] = useState({ name: "", shortName: "" });
  const [deleteUniversityTarget, setDeleteUniversityTarget] = useState<University | null>(null);
  const [deleteFacultyTarget, setDeleteFacultyTarget] = useState<Faculty | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<ArchiveTarget>(null);

  const { data: universities = [], isLoading: loadingUniversities } = useUniversities();

  const closePanel = () => setPanel(null);
  const invalidateUniversities = () => qc.invalidateQueries({ queryKey: ["admin", "universities"] });
  const invalidateFaculties = () => qc.invalidateQueries({ queryKey: ["admin", "faculties"] });

  const createUniversityMutation = useMutation({
    mutationFn: () => adminService.createUniversity({ name: univForm.name, shortName: univForm.shortName, city: univForm.city || null }),
    onSuccess: () => { invalidateUniversities(); closePanel(); },
  });
  const updateUniversityMutation = useMutation({
    mutationFn: (id: number) => adminService.updateUniversity(id, { name: univForm.name, shortName: univForm.shortName, city: univForm.city || null }),
    onSuccess: () => { invalidateUniversities(); closePanel(); },
  });
  const licenseUniversityMutation = useMutation({
    mutationFn: (id: number) => adminService.updateUniversity(id, { plan: licForm.plan, licenseActive: licForm.licenseActive, licenseExpiresAt: licForm.licenseExpiresAt || null }),
    onSuccess: () => { invalidateUniversities(); closePanel(); },
  });
  const deleteUniversityMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteUniversity(id),
    onSuccess: () => { invalidateUniversities(); setDeleteUniversityTarget(null); },
  });

  const createFacultyMutation = useMutation({
    mutationFn: (universityId: number) => adminService.createFaculty({ universityId, name: facForm.name, shortName: facForm.shortName }),
    onSuccess: () => { invalidateFaculties(); closePanel(); },
  });
  const editFacultyMutation = useMutation({
    mutationFn: (facId: number) => adminService.updateFaculty(facId, { name: facForm.name, shortName: facForm.shortName }),
    onSuccess: () => { invalidateFaculties(); closePanel(); },
  });
  const licenseFacultyMutation = useMutation({
    mutationFn: (facId: number) => adminService.setFacultyLicense(facId, { plan: licForm.plan, licenseActive: licForm.licenseActive, licenseExpiresAt: licForm.licenseExpiresAt || null }),
    onSuccess: () => { invalidateFaculties(); closePanel(); },
  });
  const deleteFacultyMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteFaculty(id),
    onSuccess: () => { invalidateFaculties(); setDeleteFacultyTarget(null); },
  });

  const createDeptMutation = useMutation({
    mutationFn: (facultyId: number) => adminService.createDepartment({ facultyId, name: deptForm.name, shortName: deptForm.shortName || undefined }),
    onSuccess: (_r, facultyId) => { qc.invalidateQueries({ queryKey: ["admin", "departments", facultyId] }); closePanel(); },
  });
  const updateDeptMutation = useMutation({
    mutationFn: (id: number) => adminService.updateDepartment(id, { name: deptForm.name, shortName: deptForm.shortName || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "departments"] }); closePanel(); },
  });
  const archiveDeptMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.archiveDepartment(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "departments"] }); setArchiveTarget(null); },
  });
  const createChairMutation = useMutation({
    mutationFn: (departmentId: number) => adminService.createChair({ departmentId, name: deptForm.name, shortName: deptForm.shortName || undefined }),
    onSuccess: (_r, departmentId) => { qc.invalidateQueries({ queryKey: ["admin", "chairs", departmentId] }); closePanel(); },
  });
  const updateChairMutation = useMutation({
    mutationFn: (id: number) => adminService.updateChair(id, { name: deptForm.name, shortName: deptForm.shortName || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "chairs"] }); closePanel(); },
  });
  const archiveChairMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.archiveChair(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "chairs"] }); setArchiveTarget(null); },
  });

  const facultyActions: FacultyActions = {
    onCreateFaculty: (universityId) => { setFacForm({ name: "", shortName: "" }); setPanel({ type: "createFaculty", universityId }); },
    onEditFaculty: (f) => { setFacForm({ name: f.name, shortName: f.shortName }); setPanel({ type: "editFaculty", f }); },
    onLicenseFaculty: (f) => {
      setLicForm({ plan: f.plan, licenseActive: f.licenseActive ?? false, licenseExpiresAt: f.licenseExpiresAt?.slice(0, 10) ?? "" });
      setPanel({ type: "licenseFaculty", f });
    },
    onLogoFaculty: (f) => setPanel({ type: "logoFaculty", f }),
    onDeleteFaculty: setDeleteFacultyTarget,
  };

  const departmentActions: DepartmentActions = {
    openNewDept: (facultyId) => { setDeptForm({ name: "", shortName: "" }); setPanel({ type: "newDept", facultyId }); },
    openEditDept: (d) => { setDeptForm({ name: d.name, shortName: d.shortName ?? "" }); setPanel({ type: "editDept", item: d }); },
    openNewChair: (departmentId) => { setDeptForm({ name: "", shortName: "" }); setPanel({ type: "newChair", departmentId }); },
    openEditChair: (ch) => { setDeptForm({ name: ch.name, shortName: ch.shortName ?? "" }); setPanel({ type: "editChair", item: ch }); },
    setArchiveTarget,
  };

  const openCreateUniversity = () => { setUnivForm({ name: "", shortName: "", city: "" }); setPanel({ type: "createUniversity" }); };
  const openEditUniversity = (u: University) => { setUnivForm({ name: u.name, shortName: u.shortName, city: u.city ?? "" }); setPanel({ type: "editUniversity", u }); };
  const openLicenseUniversity = (u: University) => {
    setLicForm({ plan: u.plan, licenseActive: u.licenseActive ?? false, licenseExpiresAt: u.licenseExpiresAt?.slice(0, 10) ?? "" });
    setPanel({ type: "licenseUniversity", u });
  };

  const savePanel = () => {
    switch (panel?.type) {
      case "createUniversity": return createUniversityMutation.mutate();
      case "editUniversity": return updateUniversityMutation.mutate(panel.u.id);
      case "licenseUniversity": return licenseUniversityMutation.mutate(panel.u.id);
      case "createFaculty": return createFacultyMutation.mutate(panel.universityId);
      case "editFaculty": return editFacultyMutation.mutate(panel.f.id);
      case "licenseFaculty": return licenseFacultyMutation.mutate(panel.f.id);
      case "newDept": return createDeptMutation.mutate(panel.facultyId);
      case "editDept": return updateDeptMutation.mutate(panel.item.id);
      case "newChair": return createChairMutation.mutate(panel.departmentId);
      case "editChair": return updateChairMutation.mutate(panel.item.id);
    }
  };

  const savePending = createUniversityMutation.isPending || updateUniversityMutation.isPending || licenseUniversityMutation.isPending
    || createFacultyMutation.isPending || editFacultyMutation.isPending || licenseFacultyMutation.isPending
    || createDeptMutation.isPending || updateDeptMutation.isPending || createChairMutation.isPending || updateChairMutation.isPending;
  const saveError = createUniversityMutation.isError || updateUniversityMutation.isError || licenseUniversityMutation.isError
    || createFacultyMutation.isError || editFacultyMutation.isError || licenseFacultyMutation.isError;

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
    title: <UniversityCardHeader u={u} onEdit={openEditUniversity} onLicense={openLicenseUniversity} onDelete={setDeleteUniversityTarget} />,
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
          <SectionHeader num="01" title={t("institutions.section")} />
          <div className="mt-4">
            {loadingUniversities && <p className="text-xs text-txt-4">{tc("common.loading")}</p>}
            {!loadingUniversities && universities.length === 0 && (
              <p className="rounded-lg border border-border bg-ink-200 px-4 py-10 text-center text-sm text-txt-4">{t("universities.empty")}</p>
            )}
            {!loadingUniversities && universities.length > 0 && (
              <Accordion
                items={universityItems}
                openIds={openUniversityIds}
                onToggle={(id) => setOpenUniversityIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))}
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
        {isUniversityForm && (
          <div className="space-y-4">
            <Field label={t("shared.fields.name")}>
              <input className={iS} value={univForm.name} onChange={(e) => setUnivForm({ ...univForm, name: e.target.value })} placeholder={t("shared.placeholders.university")} />
            </Field>
            <Field label={t("shared.fields.shortName")}>
              <input className={iS} value={univForm.shortName} onChange={(e) => setUnivForm({ ...univForm, shortName: e.target.value })} placeholder={t("shared.placeholders.universityShort")} />
            </Field>
            <Field label={t("shared.fields.city")}>
              <input className={iS} value={univForm.city} onChange={(e) => setUnivForm({ ...univForm, city: e.target.value })} placeholder={t("shared.placeholders.city")} />
            </Field>
            <FormError message={saveError ? t("shared.errors.createError") : null} />
          </div>
        )}
        {isFacultyForm && (
          <div className="space-y-4">
            <Field label={t("shared.fields.name")}>
              <input className={iS} value={facForm.name} onChange={(e) => setFacForm({ ...facForm, name: e.target.value })} />
            </Field>
            <Field label={t("shared.fields.shortName")}>
              <input className={iS} value={facForm.shortName} onChange={(e) => setFacForm({ ...facForm, shortName: e.target.value })} />
            </Field>
            <FormError message={saveError ? t("shared.errors.createError") : null} />
          </div>
        )}
        {isLicenseForm && (
          <div className="space-y-4">
            <Field label={t("shared.fields.plan")}>
              <Select className={iS} value={licForm.plan} onChange={(e) => setLicForm({ ...licForm, plan: e.target.value })}>
                {PLAN_TYPES.map((p) => <option key={p} value={p}>{t(`shared.plans.${p}`)}</option>)}
              </Select>
            </Field>
            <Field label={t("shared.fields.licenseExpires")}>
              <input type="date" className={iS} value={licForm.licenseExpiresAt} onChange={(e) => setLicForm({ ...licForm, licenseExpiresAt: e.target.value })} />
            </Field>
            <label className="flex items-center gap-3 text-sm text-txt-2">
              <input type="checkbox" checked={licForm.licenseActive}
                onChange={(e) => setLicForm({ ...licForm, licenseActive: e.target.checked })} className="accent-primary-300 w-4 h-4" />
              {t("shared.fields.licenseActive")}
            </label>
            <FormError message={saveError ? t("shared.errors.createError") : null} />
          </div>
        )}
        {isFacultyLogo && panel?.type === "logoFaculty" && (
          <FacultyLogoFormCell facultyId={panel.f.id} currentLogoUrl={panel.f.logoUrl ?? null} onClose={closePanel} />
        )}
        {isDeptForm && (
          <div className="space-y-4">
            <Field label={t("departments.nameLabel")}>
              <input className={iS} value={deptForm.name} onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })} placeholder={t("departments.nameLabel")} />
            </Field>
            <Field label={t("departments.shortNameLabel")}>
              <input className={iS} value={deptForm.shortName} onChange={(e) => setDeptForm({ ...deptForm, shortName: e.target.value })} placeholder={t("departments.shortNameLabel")} />
            </Field>
          </div>
        )}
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
