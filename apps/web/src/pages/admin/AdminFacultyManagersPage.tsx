import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader, SidePanel, FormError, Button, Plus, UserCog, Check, X } from "@tapizlabs/ui";
import { SectionHeader } from "../../features/dashboard";
import {
  adminService,
  AdminSearchInput,
  FilterBar,
  InfoBanner,
  Field,
  adminInputClass as iS,
  ManagerTableRow,
  ManagerSkeletonRows,
  EMPTY_CREATE,
  EMPTY_EDIT,
  type FacultyManager,
} from "../../features/admin";
import { AdminFacultyManagersDialogs, useFacultyManagersView, type Faculty, type University } from "./admin-faculty-managers-page";

type PanelMode = { type: "create" } | { type: "edit"; m: FacultyManager } | null;

export default function AdminFacultyManagersPage() {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const qc = useQueryClient();
  const [panel, setPanel] = useState<PanelMode>(null);
  const [createForm, setCreateForm] = useState(EMPTY_CREATE);
  const [editForm, setEditForm] = useState(EMPTY_EDIT);
  const [deleteTarget, setDeleteTarget] = useState<FacultyManager | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<FacultyManager | null>(null);
  const [resetTarget, setResetTarget] = useState<FacultyManager | null>(null);
  const [resetResult, setResetResult] = useState<{ manager: FacultyManager; temporaryPassword: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [filterUnivId, setFilterUnivId] = useState<number | null>(null);
  const [filterFacId, setFilterFacId] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  const { data: managers = [], isLoading } = useQuery<FacultyManager[]>({
    queryKey: ["admin", "faculty-managers"],
    queryFn: () => adminService.getFacultyManagers().then((r) => r.data),
  });

  const { data: universities = [] } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

  const { data: faculties = [] } = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties", createForm.universityId],
    queryFn: () => adminService.getFaculties(createForm.universityId as number).then((r) => r.data),
    enabled: !!createForm.universityId,
  });

  const { data: filterFaculties = [] } = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties", filterUnivId],
    queryFn: () => adminService.getFaculties(filterUnivId as number).then((r) => r.data),
    enabled: !!filterUnivId,
  });

  const { data: allFaculties = [] } = useQuery<Faculty[]>({
    queryKey: ["admin", "faculties-all"],
    queryFn: async () => {
      const univsRes = await adminService.getUniversities();
      const univs: University[] = univsRes.data;
      const results = await Promise.all(univs.map((u) => adminService.getFaculties(u.id).then((r) => r.data as Faculty[])));
      return results.flat();
    },
  });

  const closePanel = () => setPanel(null);

  const createMutation = useMutation({
    mutationFn: () => adminService.createFacultyManager({ facultyId: Number(createForm.facultyId), email: createForm.email, firstName: createForm.firstName, lastName: createForm.lastName, password: createForm.password }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] }); closePanel(); setCreateForm(EMPTY_CREATE); },
  });

  const editMutation = useMutation({
    mutationFn: (id: number) => adminService.updateFacultyManager(id, { firstName: editForm.firstName, lastName: editForm.lastName, email: editForm.email }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] }); closePanel(); },
  });

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => adminService.activateFacultyManager(id, isActive),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] }); setConfirmToggle(null); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteFacultyManager(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] }); setDeleteTarget(null); },
  });

  const resetPasswordMutation = useMutation({
    mutationFn: (id: number) => adminService.resetFacultyManagerPassword(id).then((r) => r.data),
    onSuccess: (data) => {
      if (!resetTarget) return;
      setResetResult({ manager: resetTarget, temporaryPassword: data.temporaryPassword });
      setResetTarget(null);
      setCopied(false);
    },
  });

  const handleCopyPassword = useCallback(() => {
    if (!resetResult) return;
    navigator.clipboard.writeText(resetResult.temporaryPassword).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [resetResult]);

  const openCreate = () => { setCreateForm(EMPTY_CREATE); setPanel({ type: "create" }); };
  const openEdit = (m: FacultyManager) => {
    setEditForm({ firstName: m.firstName, lastName: m.lastName, email: m.email });
    setPanel({ type: "edit", m });
  };

  const savePanel = () => {
    if (panel?.type === "create") createMutation.mutate();
    else if (panel?.type === "edit") editMutation.mutate(panel.m.id);
  };
  const savePending = createMutation.isPending || editMutation.isPending;
  const isCreate = panel?.type === "create";

  const { filtered, facultyLabel } = useFacultyManagersView({
    managers,
    filterUnivId,
    filterFacId,
    filterFaculties,
    search,
    allFaculties,
  });

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<UserCog size={18} />}
          title={t("facultyManagers.title")}
          subtitle={t("facultyManagers.subtitle", { count: managers.length })}
          actions={
            <Button variant="primary" icon={<Plus size={14} />} onClick={openCreate}>
              {t("facultyManagers.toggleOpen")}
            </Button>
          }
        />

        <InfoBanner text={t("facultyManagers.info")} />

        <FilterBar
          universities={universities} faculties={filterFaculties}
          universityId={filterUnivId} facultyId={filterFacId}
          onUniversity={(id) => { setFilterUnivId(id); setFilterFacId(null); }}
          onFaculty={(id) => setFilterFacId(id)}
        />

        <AdminSearchInput
          value={search}
          onChange={setSearch}
          placeholder={t("shared.searchPlaceholder")}
        />

        <section>
          <SectionHeader num="01" title={t("facultyManagers.section")} />
          <div className="border border-border">
            <table className="w-full text-sm table-collapse">
              <thead className="hidden md:table-header-group">
                <tr className="border-b border-border bg-ink-300">
                  {[t("facultyManagers.columns.name"), t("facultyManagers.columns.email"), t("facultyManagers.columns.institution"), t("facultyManagers.columns.status"), t("facultyManagers.columns.actions")].map((h) => (
                    <th key={h} className="px-4 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? <ManagerSkeletonRows /> : filtered.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">{t("facultyManagers.empty")}</td></tr>
                ) : filtered.map((m) => (
                  <ManagerTableRow
                    key={m.id} m={m}
                    facultyLabel={facultyLabel}
                    universities={universities}
                    allFaculties={allFaculties}
                    onEdit={openEdit}
                    onToggleActive={setConfirmToggle}
                    onDelete={setDeleteTarget}
                    onResetPassword={setResetTarget}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <SidePanel
        isOpen={panel !== null}
        onClose={closePanel}
        title={isCreate ? t("shared.forms.newManager") : t("shared.actions.edit")}
        subtitle={t("facultyManagers.section")}
        icon={<UserCog size={18} />}
        closeLabel={tc("common.cancel")}
        footer={
          <div className="flex gap-2">
            <Button fullWidth icon={<Check size={14} />} onClick={savePanel} loading={savePending}>
              {isCreate ? t("shared.actions.create") : tc("common.save")}
            </Button>
            <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={closePanel}>
              {tc("common.cancel")}
            </Button>
          </div>
        }
      >
        {isCreate ? (
          <div className="space-y-4">
            <Field label={t("shared.fields.university")}>
              <select className={iS} value={createForm.universityId}
                onChange={(e) => setCreateForm({ ...createForm, universityId: e.target.value ? Number(e.target.value) : "", facultyId: "" })}>
                <option value="">{t("shared.options.selectUniversity")}</option>
                {universities.map((u) => <option key={u.id} value={u.id}>{u.shortName} — {u.name}</option>)}
              </select>
            </Field>
            <Field label={t("shared.fields.faculty")}>
              <select className={iS} value={createForm.facultyId}
                onChange={(e) => setCreateForm({ ...createForm, facultyId: e.target.value ? Number(e.target.value) : "" })}
                disabled={!createForm.universityId}>
                <option value="">{t("shared.options.selectFaculty")}</option>
                {faculties.map((f) => <option key={f.id} value={f.id}>{f.shortName} — {f.name}</option>)}
              </select>
            </Field>
            <Field label={t("shared.fields.email")}>
              <input type="email" className={iS} value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} placeholder="email@example.com" />
            </Field>
            <Field label={t("shared.fields.firstName")}>
              <input className={iS} value={createForm.firstName} onChange={(e) => setCreateForm({ ...createForm, firstName: e.target.value })} />
            </Field>
            <Field label={t("shared.fields.lastName")}>
              <input className={iS} value={createForm.lastName} onChange={(e) => setCreateForm({ ...createForm, lastName: e.target.value })} />
            </Field>
            <Field label={t("shared.fields.password")}>
              <input type="password" className={iS} value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} />
            </Field>
            <FormError message={createMutation.isError ? t("shared.errors.createErrorCheck") : null} />
          </div>
        ) : (
          <div className="space-y-4">
            <Field label={t("shared.fields.firstName")}>
              <input className={iS} value={editForm.firstName} onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })} />
            </Field>
            <Field label={t("shared.fields.lastName")}>
              <input className={iS} value={editForm.lastName} onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })} />
            </Field>
            <Field label={t("shared.fields.email")}>
              <input type="email" className={iS} value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
            </Field>
            <FormError message={editMutation.isError ? t("shared.errors.createErrorCheck") : null} />
          </div>
        )}
      </SidePanel>

      <AdminFacultyManagersDialogs
        confirmToggle={confirmToggle}
        deleteTarget={deleteTarget}
        resetTarget={resetTarget}
        resetResult={resetResult}
        copied={copied}
        activatePending={activateMutation.isPending}
        deletePending={deleteMutation.isPending}
        resetPending={resetPasswordMutation.isPending}
        onConfirmToggle={() => {
          if (!confirmToggle) return;
          activateMutation.mutate({ id: confirmToggle.id, isActive: !confirmToggle.isActive });
        }}
        onCancelToggle={() => setConfirmToggle(null)}
        onConfirmDelete={() => {
          if (!deleteTarget) return;
          deleteMutation.mutate(deleteTarget.id);
        }}
        onCancelDelete={() => setDeleteTarget(null)}
        onConfirmReset={() => {
          if (!resetTarget) return;
          resetPasswordMutation.mutate(resetTarget.id);
        }}
        onCancelReset={() => setResetTarget(null)}
        onCopyPassword={handleCopyPassword}
        onCloseResetResult={() => setResetResult(null)}
      />
    </Layout>
  );
}

