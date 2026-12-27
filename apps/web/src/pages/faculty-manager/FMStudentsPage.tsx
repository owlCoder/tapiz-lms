import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { BaseModal, Button, Checkbox, Clock, ConfirmDialog, EmptyState, FileUpload, Trash, UserCheck, UserMinus } from "@tapizlabs/ui";
import { FMStudentAbsences, StudentImportDialog, facultyManagerService, useFacultyKpi, studentIndexLabel, type FMStudentRow, type StudyProgram } from "../../features/facultyManager";
import { useToast } from "../../shared/hooks/useToast";
import { useApiError } from "../../shared/hooks/useApiError";
import { ScreenTitle } from "../../shared/components/ui/ScreenTitle";
import { ListSearchInput } from "../../shared/components/ui/ListSearchInput";
import { PersonRow } from "../../shared/components/ui/PersonRow";
import { Directory } from "../../shared/components/ui/directory/Directory";
import { PageLoadingState } from "../../shared/components/ui/skeleton/PageLoadingState";
import { formatDateLong } from "../../utils/date";
import { BulkApproveStudents, usePendingSelection } from "../../features/students";

export default function FMStudentsPage() {
  const { t } = useTranslation("admin");
  const { t: tCommon } = useTranslation("common");
  const qc = useQueryClient();
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const [reviewing, setReviewing] = useState(false);
  const [confirmToggle, setConfirmToggle] = useState<FMStudentRow | null>(null);
  const [confirmApprove, setConfirmApprove] = useState<FMStudentRow | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<FMStudentRow | null>(null);
  const [search, setSearch] = useState("");
  const [importOpen, setImportOpen] = useState(false);

  const { data: students = [], isLoading: loadingActive } = useQuery<FMStudentRow[]>({
    queryKey: ["fm", "students"],
    queryFn: () => facultyManagerService.getStudents().then((r) => r.data),
  });

  const { data: pendingStudents = [], isLoading: loadingPending } = useQuery<FMStudentRow[]>({
    queryKey: ["fm", "students", "pending"],
    queryFn: () => facultyManagerService.getPendingStudents().then((r) => r.data),
  });

  const { data: programs = [] } = useQuery<StudyProgram[]>({
    queryKey: ["fm", "study-programs"],
    queryFn: () => facultyManagerService.getStudyPrograms().then((r) => r.data),
  });
  const { data: kpi } = useFacultyKpi();

  const activateMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      facultyManagerService.activateStudent(id, isActive),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fm", "students"] });
      setConfirmToggle(null);
    },
  });

  const approveMutation = useMutation({
    mutationFn: (id: number) => facultyManagerService.approveStudent(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fm", "students"] });
      qc.invalidateQueries({ queryKey: ["fm", "students", "pending"] });
      setConfirmApprove(null);
      showToast(t("fm.students.pending.approveSuccess"), true);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => facultyManagerService.deleteStudent(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["fm", "students"] });
      qc.invalidateQueries({ queryKey: ["fm", "students", "pending"] });
      setConfirmDelete(null);
      showToast(t("fm.students.pending.deleteSuccess"), true);
    },
    onError: (error: unknown) => {
      showToast(resolveApiError(error, t("fm.students.pending.deleteError")), false);
      setConfirmDelete(null);
    },
  });

  const filtered = search.trim()
    ? students.filter((s) =>
        `${s.firstName} ${s.lastName} ${s.email}`.toLowerCase().includes(search.trim().toLowerCase()),
      )
    : students;
  const pendingIds = useMemo(() => pendingStudents.map((s) => s.id), [pendingStudents]);
  const selection = usePendingSelection(pendingIds);
  const rowMeta = (s: FMStudentRow) => ({
    firstName: s.firstName,
    lastName: s.lastName,
    meta: [studentIndexLabel(s), s.email],
    menuLabel: `${t("fm.students.columns.actions")}: ${s.firstName} ${s.lastName}`,
  });

  return (
    <div className="flex flex-col gap-3">
      <ScreenTitle title={t("fm.students.title")} subtitle={t("fm.students.subtitle", { count: students.length })}>
        {pendingStudents.length > 0 && (
          <Button variant="secondary" icon={<Clock size={14} />} onClick={() => setReviewing(true)}>
            {`${t("fm.students.pending.tab")} (${pendingStudents.length})`}
          </Button>
        )}
        <Button variant="primary" icon={<FileUpload size={14} />} onClick={() => setImportOpen(true)}>
          {t("fm.students.import.open")}
        </Button>
      </ScreenTitle>

      <Directory
        columns={[t("directory.index")]}
        loading={loadingActive}
        empty={{ title: t("students.empty"), description: t("students.emptyDesc") }}
        toolbar={<ListSearchInput className="min-w-0 flex-1 sm:max-w-sm" value={search} onChange={setSearch} placeholder={t("shared.searchPlaceholder")} />}
        people={filtered.map((s) => {
          const active = s.isActive !== false;
          const absences = kpi?.atRiskStudents.filter((row) => row.studentId === s.id) ?? [];
          return {
            id: s.id,
            firstName: s.firstName,
            lastName: s.lastName,
            email: s.email,
            active,
            cells: [studentIndexLabel(s) ?? ""],
            facts: [
              { label: t("directory.index"), value: studentIndexLabel(s) ?? "" },
              { label: t("directory.studyProgram"), value: programs.find((program) => program.shortName === s.smer)?.name ?? s.smer ?? "" },
              { label: t("directory.enrollmentYear"), value: s.enrollmentYear ? String(s.enrollmentYear) : "" },
              { label: t("directory.group"), value: s.grupa ? String(s.grupa) : "" },
              { label: t("directory.created"), value: s.createdAt ? formatDateLong(s.createdAt) : "" },
            ],
            extra: absences.length > 0 ? <FMStudentAbsences rows={absences} /> : null,
            actions: [{
              key: "toggle",
              label: active ? t("shared.actions.deactivate") : t("shared.actions.activate"),
              icon: active ? <UserMinus size={14} /> : <UserCheck size={14} />,
              danger: active,
              onSelect: () => setConfirmToggle(s),
            }],
          };
        })}
      />

      {/* Accounts students made themselves, waiting to be let in. */}
      <BaseModal isOpen={reviewing} onClose={() => setReviewing(false)} size="xl" title={t("fm.students.pending.tab")} icon={<Clock size={20} />}>
        {loadingPending ? (
          <PageLoadingState size="compact" />
        ) : pendingStudents.length === 0 ? (
          <EmptyState size="compact" surface={false} icon={<Clock size={20} />} title={t("fm.students.pending.empty")} description={t("fm.students.pending.emptyDesc")} />
        ) : (
          <div className="space-y-3">
            <Checkbox checked={selection.allSelected} onChange={selection.toggleAll} label={tCommon("bulkApproval.selectAll")} />
            <BulkApproveStudents students={pendingStudents} selection={selection} />
            <ul>
              {pendingStudents.map((s) => (
                <PersonRow
                  key={s.id}
                  {...rowMeta(s)}
                  leading={<Checkbox checked={selection.isSelected(s.id)} onChange={() => selection.toggle(s.id)} aria-label={tCommon("bulkApproval.selectRow", { name: `${s.firstName} ${s.lastName}` })} />}
                  action={
                    <Button variant="secondary" size="sm" icon={<UserCheck size={14} />} onClick={() => setConfirmApprove(s)}>
                      {t("fm.students.pending.approveLabel")}
                    </Button>
                  }
                  menu={[{ key: "delete", label: t("fm.students.pending.deleteLabel"), icon: <Trash size={14} />, danger: true, onSelect: () => setConfirmDelete(s) }]}
                />
              ))}
            </ul>
          </div>
        )}
      </BaseModal>

      {confirmToggle && (
        <ConfirmDialog
          title={
            confirmToggle.isActive !== false
              ? t("fm.students.confirm.deactivateTitle", {
                  firstName: confirmToggle.firstName,
                  lastName: confirmToggle.lastName,
                })
              : t("fm.students.confirm.activateTitle", {
                  firstName: confirmToggle.firstName,
                  lastName: confirmToggle.lastName,
                })
          }
          description={
            confirmToggle.isActive !== false
              ? t("fm.students.confirm.deactivateDesc")
              : t("fm.students.confirm.activateDesc")
          }
          confirmLabel={
            confirmToggle.isActive !== false
              ? t("fm.students.confirm.deactivateLabel")
              : t("fm.students.confirm.activateLabel")
          }
          danger={confirmToggle.isActive !== false}
          icon={confirmToggle.isActive !== false ? <UserMinus size={16} /> : <UserCheck size={16} />}
          loading={activateMutation.isPending}
          onConfirm={() =>
            activateMutation.mutate({
              id: confirmToggle.id,
              isActive: !(confirmToggle.isActive !== false),
            })
          }
          onCancel={() => setConfirmToggle(null)}
        />
      )}

      {confirmApprove && (
        <ConfirmDialog
          title={t("fm.students.confirm.approveTitle", {
            firstName: confirmApprove.firstName,
            lastName: confirmApprove.lastName,
          })}
          description={t("fm.students.confirm.approveDesc")}
          confirmLabel={t("fm.students.confirm.approveLabel")}
          danger={false}
          icon={<UserCheck size={16} />}
          loading={approveMutation.isPending}
          onConfirm={() => approveMutation.mutate(confirmApprove.id)}
          onCancel={() => setConfirmApprove(null)}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          title={t("fm.students.confirm.deleteTitle", {
            firstName: confirmDelete.firstName,
            lastName: confirmDelete.lastName,
          })}
          description={t("fm.students.confirm.deleteDesc")}
          confirmLabel={t("fm.students.confirm.deleteLabel")}
          danger
          icon={<Trash size={16} />}
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(confirmDelete.id)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      <StudentImportDialog isOpen={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  );
}

