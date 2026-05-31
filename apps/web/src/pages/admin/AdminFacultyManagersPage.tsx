import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard";
import { Button } from "../../shared/components/ui/forms/Button";
import { Plus, UserCog } from "../../shared/components/icons";
import {
  adminService,
  AdminSearchInput,
  FilterBar,
  InfoBanner,
  ManagerCreateForm,
  ManagerTableRow,
  ManagerSkeletonRows,
  EMPTY_CREATE,
  EMPTY_EDIT,
  type FacultyManager,
} from "../../features/admin";
import { AdminFacultyManagersDialogs, useFacultyManagersView, type Faculty, type University } from "./admin-faculty-managers-page";

export default function AdminFacultyManagersPage() {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [editTarget, setEditTarget] = useState<FacultyManager | null>(null);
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

  const createMutation = useMutation({
    mutationFn: () => adminService.createFacultyManager({ facultyId: Number(createForm.facultyId), email: createForm.email, firstName: createForm.firstName, lastName: createForm.lastName, password: createForm.password }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] }); setShowCreate(false); setCreateForm(EMPTY_CREATE); },
  });

  const editMutation = useMutation({
    mutationFn: (id: number) => adminService.updateFacultyManager(id, { firstName: editForm.firstName, lastName: editForm.lastName, email: editForm.email }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "faculty-managers"] }); setEditTarget(null); },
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

  const openEdit = (m: FacultyManager) => {
    setEditForm({ firstName: m.firstName, lastName: m.lastName, email: m.email });
    setEditTarget(m);
  };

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
          action={
            <Button variant="primary" icon={<Plus size={14} />} onClick={() => { setShowCreate((v) => !v); setEditTarget(null); }}>
              {showCreate ? t("facultyManagers.toggleClose") : t("facultyManagers.toggleOpen")}
            </Button>
          }
        />

        <InfoBanner text={t("facultyManagers.info")} />

        {showCreate && (
          <ManagerCreateForm
            form={createForm} onChange={setCreateForm}
            universities={universities} faculties={faculties}
            onSave={() => createMutation.mutate()}
            onCancel={() => { setShowCreate(false); setCreateForm(EMPTY_CREATE); }}
            isPending={createMutation.isPending}
            isError={createMutation.isError}
          />
        )}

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
                    isEditOpen={editTarget?.id === m.id}
                    editForm={editForm} onEditFormChange={setEditForm}
                    facultyLabel={facultyLabel}
                    universities={universities}
                    allFaculties={allFaculties}
                    onEdit={openEdit}
                    onToggleActive={setConfirmToggle}
                    onDelete={setDeleteTarget}
                    onResetPassword={setResetTarget}
                    onSaveEdit={() => editMutation.mutate(m.id)}
                    onCancelEdit={() => setEditTarget(null)}
                    editPending={editMutation.isPending}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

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
