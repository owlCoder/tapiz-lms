import { useState, useMemo, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { Button } from "../../shared/components/ui/forms/Button";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { CheckSquare, Plus, Refresh, Trash, UserCheck, UserMinus } from "../../shared/components/icons";
import { BaseModal } from "../../shared/components/ui/modals/BaseModal";
import { adminService } from "../../features/admin/services/adminService";
import { AdminSearchInput } from "../../features/admin/components/AdminSearchInput";
import { FilterBar } from "../../features/admin/components/FilterBar";
import { InfoBanner } from "../../features/admin/components/InfoBanner";
import { ManagerCreateForm } from "../../features/admin/components/managers/ManagerCreateForm";
import { ManagerTableRow, type FacultyManager } from "../../features/admin/components/managers/ManagerTableRow";
import { ManagerSkeletonRows } from "../../features/admin/components/managers/ManagerSkeletonRows";
import { EMPTY_CREATE, EMPTY_EDIT } from "../../features/admin/components/managers/managerFormDefaults";

interface University { id: number; name: string; shortName: string; }
interface Faculty { id: number; name: string; shortName: string; }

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

  const facultyLabel = (facId: number) => {
    const f = allFaculties.find((x) => x.id === facId);
    return f ? f.shortName : `F${facId}`;
  };

  const filtered = useMemo(() => {
    let list = managers;
    if (filterFacId) {
      list = list.filter((m) => m.facultyId === filterFacId);
    } else if (filterUnivId) {
      const facIds = new Set(filterFaculties.map((f) => f.id));
      list = list.filter((m) => facIds.has(m.facultyId));
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((m) =>
        `${m.firstName} ${m.lastName}`.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q)
      );
    }
    return list;
  }, [managers, filterUnivId, filterFacId, filterFaculties, search]);

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<CheckSquare size={18} />}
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

      {confirmToggle && (
        <ConfirmDialog
          title={confirmToggle.isActive ? t("facultyManagers.confirm.deactivateTitle", { firstName: confirmToggle.firstName, lastName: confirmToggle.lastName }) : t("facultyManagers.confirm.activateTitle", { firstName: confirmToggle.firstName, lastName: confirmToggle.lastName })}
          description={confirmToggle.isActive ? t("facultyManagers.confirm.deactivateDesc") : t("facultyManagers.confirm.activateDesc")}
          confirmLabel={confirmToggle.isActive ? t("facultyManagers.confirm.deactivateLabel") : t("facultyManagers.confirm.activateLabel")}
          danger={confirmToggle.isActive ?? false}
          icon={confirmToggle.isActive ? <UserMinus size={16} /> : <UserCheck size={16} />}
          loading={activateMutation.isPending}
          onConfirm={() => activateMutation.mutate({ id: confirmToggle.id, isActive: !confirmToggle.isActive })}
          onCancel={() => setConfirmToggle(null)}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={t("facultyManagers.confirm.deleteTitle", { firstName: deleteTarget.firstName, lastName: deleteTarget.lastName })}
          description={t("facultyManagers.confirm.deleteDesc")}
          confirmLabel={t("facultyManagers.confirm.deleteLabel")} danger
          icon={<Trash size={16} />}
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {resetTarget && (
        <ConfirmDialog
          title={t("facultyManagers.confirm.resetTitle")}
          description={t("facultyManagers.confirm.resetDesc", { firstName: resetTarget.firstName, lastName: resetTarget.lastName })}
          confirmLabel={t("facultyManagers.confirm.resetLabel")}
          icon={<Refresh size={16} />}
          loading={resetPasswordMutation.isPending}
          onConfirm={() => resetPasswordMutation.mutate(resetTarget.id)}
          onCancel={() => setResetTarget(null)}
        />
      )}

      {resetResult && (
        <BaseModal
          isOpen
          onClose={() => setResetResult(null)}
          title={t("facultyManagers.confirm.resetSuccessTitle")}
          icon={<Refresh size={22} />}
          xShown
          size="sm"
        >
          <div className="space-y-4">
            <p className="text-sm text-ink-600">
              {t("facultyManagers.confirm.resetSuccessDesc", {
                firstName: resetResult.manager.firstName,
                lastName: resetResult.manager.lastName,
              })}
            </p>
            <div className="flex items-center gap-2 rounded-md border border-border bg-ink-100 px-3 py-2">
              <code className="flex-1 select-all font-mono text-sm text-primary-400 break-all">
                {resetResult.temporaryPassword}
              </code>
              <Button variant="secondary" onClick={handleCopyPassword} className="shrink-0">
                {copied ? t("facultyManagers.confirm.resetPasswordCopied") : t("facultyManagers.confirm.resetPasswordCopy")}
              </Button>
            </div>
            <div className="flex justify-end">
              <Button variant="primary" onClick={() => setResetResult(null)}>
                {t("facultyManagers.confirm.resetPasswordClose")}
              </Button>
            </div>
          </div>
        </BaseModal>
      )}
    </Layout>
  );
}

