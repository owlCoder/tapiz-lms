import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, Edit, Plus, RefreshCw, Trash, UserCheck, UserMinus } from "@tapizlabs/ui";
import {
  FilterBar,
  ManagerFormDialog,
  adminService,
  institutionLabel,
  useAllFaculties,
  useUniversities,
  useFacultiesByUniversity,
  type FacultyManager,
} from "../../features/admin";
import { AdminFacultyManagersDialogs, useFacultyManagersView } from "./admin-faculty-managers-page";
import { ScreenTitle } from "../../shared/components/ui/ScreenTitle";
import { ListSearchInput } from "../../shared/components/ui/ListSearchInput";
import { Directory } from "../../shared/components/ui/directory/Directory";

/** Undefined is closed, null creates a new account. */
type FormTarget = FacultyManager | null | undefined;

export default function AdminFacultyManagersPage() {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const [formTarget, setFormTarget] = useState<FormTarget>(undefined);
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

  const { data: universities = [] } = useUniversities();

  const { data: filterFaculties = [] } = useFacultiesByUniversity(filterUnivId || null);

  const { data: allFaculties = [] } = useAllFaculties();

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

  const { filtered } = useFacultyManagersView({
    managers,
    filterUnivId,
    filterFacId,
    filterFaculties,
    search,
    allFaculties,
  });

  return (
    <div className="flex flex-col gap-3">
      <ScreenTitle title={t("facultyManagers.title")} subtitle={t("facultyManagers.subtitle", { count: managers.length })}>
        <Button variant="primary" icon={<Plus size={14} />} onClick={() => setFormTarget(null)}>
          {t("facultyManagers.toggleOpen")}
        </Button>
      </ScreenTitle>

      <Directory
        columns={[t("directory.institution")]}
        loading={isLoading}
        empty={{ title: t("facultyManagers.empty") }}
        toolbar={
          <>
            <ListSearchInput className="min-w-0 flex-1 basis-60" value={search} onChange={setSearch} placeholder={t("shared.searchPlaceholder")} />
            <div className="w-full xl:w-auto xl:min-w-md">
              <FilterBar
                universities={universities} faculties={filterFaculties}
                universityId={filterUnivId} facultyId={filterFacId}
                onUniversity={(id) => { setFilterUnivId(id); setFilterFacId(null); }}
                onFaculty={(id) => setFilterFacId(id)}
              />
            </div>
          </>
        }
        people={filtered.map((m) => {
          const institution = institutionLabel({ ...m, universityId: allFaculties.find((f) => f.id === m.facultyId)?.universityId }, allFaculties, universities) ?? "";
          return {
            id: m.id,
            firstName: m.firstName,
            lastName: m.lastName,
            email: m.email,
            active: Boolean(m.isActive),
            cells: [institution],
            facts: [{ label: t("directory.institution"), value: institution }],
            actions: [
              { key: "edit", primary: true, label: t("shared.actions.edit"), icon: <Edit size={14} />, onSelect: () => setFormTarget(m) },
              { key: "reset", label: t("facultyManagers.confirm.resetLabel"), icon: <RefreshCw size={14} />, onSelect: () => setResetTarget(m) },
              {
                key: "toggle",
                label: m.isActive ? t("shared.actions.deactivate") : t("shared.actions.activate"),
                icon: m.isActive ? <UserMinus size={14} /> : <UserCheck size={14} />,
                onSelect: () => setConfirmToggle(m),
              },
              { key: "delete", label: t("shared.actions.delete"), icon: <Trash size={14} />, danger: true, onSelect: () => setDeleteTarget(m) },
            ],
          };
        })}
      />

      {formTarget !== undefined ? <ManagerFormDialog manager={formTarget} onClose={() => setFormTarget(undefined)} /> : null}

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
    </div>
  );
}
