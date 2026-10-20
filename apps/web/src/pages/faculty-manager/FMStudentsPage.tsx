import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { Checkbox, Surface } from "@tapizlabs/ui";
import { SectionHeader } from "../../features/dashboard";
import { ConfirmDialog } from "@tapizlabs/ui";
import { UserCheck, UserMinus, Clock, Trash, FileUpload } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { TableEmptyState } from "../../shared/components/shared/TableEmptyState";
import { facultyManagerService } from "../../features/facultyManager";
import { AdminSearchInput } from "../../features/admin";
import { InfoBanner } from "../../features/admin";
import { FMStudentTableRow, type FMStudentRow } from "../../features/facultyManager";
import { FMPendingStudentTableRow } from "../../features/facultyManager";
import { StudentImportDialog } from "../../features/facultyManager";
import { useToast } from "../../shared/hooks/useToast";
import { useApiError } from "../../shared/hooks/useApiError";
import { SegmentedTabs } from "../../shared/components/ui/segmentedTabs";
import { PageLoadingState } from "../../shared/components/ui/skeleton/PageLoadingState";
import { BulkApproveStudents, usePendingSelection } from "../../features/students";

type Tab = "active" | "pending";

export default function FMStudentsPage() {
  const { t } = useTranslation("admin");
  const { t: tCommon } = useTranslation("common");
  const qc = useQueryClient();
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const [tab, setTab] = useState<Tab>("active");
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

  const isLoading = tab === "active" ? loadingActive : loadingPending;
  const source = tab === "active" ? students : pendingStudents;
  const filtered = search.trim()
    ? source.filter((s) =>
        `${s.firstName} ${s.lastName} ${s.email}`.toLowerCase().includes(search.trim().toLowerCase()),
      )
    : source;
  // Only rows visible on the pending tab can be selected, so a search filter also narrows approval.
  const visiblePendingIds = useMemo(() => (tab === "pending" ? filtered.map((s) => s.id) : []), [tab, filtered]);
  const selection = usePendingSelection(visiblePendingIds);

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "active",  label: t("fm.students.pending.tabActive"), count: students.length },
    { key: "pending", label: t("fm.students.pending.tab"),       count: pendingStudents.length },
  ];

  return (
    <>
      <div className="space-y-5">
        <PageHeader
          icon={<UserCheck size={18} />}
          title={t("fm.students.title")}
          subtitle={
            tab === "active"
              ? t("fm.students.subtitle", { count: students.length })
              : t("fm.students.pending.subtitle", { count: pendingStudents.length })
          }
          action={
            // Offered on the active tab only: the pending tab is about approving people who
            // already registered themselves, which is the opposite direction from an import.
            tab === "active" ? (
              <Button variant="primary" icon={<FileUpload size={14} />} onClick={() => setImportOpen(true)}>
                {t("fm.students.import.open")}
              </Button>
            ) : undefined
          }
          aside={<InfoBanner text={tab === "active" ? t("fm.students.info") : t("fm.students.pending.info")} />}
        />

        {/* Tabs */}
        <SegmentedTabs
          activeId={tab}
          onChange={setTab}
          className="grid grid-cols-2"
          items={tabs.map(({ key, label, count }) => ({
            id: key,
            label,
            icon: key === "active" ? <UserCheck size={14} /> : <Clock size={14} />,
            badge: key === "pending" && count > 0 ? count : undefined,
          }))}
        />

        <AdminSearchInput
          value={search}
          onChange={setSearch}
          placeholder={t("shared.searchPlaceholder")}
        />

        <section>
          <SectionHeader title={t("students.section")} />
          {tab === "pending" && (
            <div className="mt-4">
              <BulkApproveStudents students={filtered} selection={selection} />
            </div>
          )}
          <Surface radius="xl" padding="none" className="mt-4 max-w-full overflow-hidden border-border/60">
            <table className="w-full text-sm table-collapse">
              <thead className="hidden md:table-header-group">
                <tr className="tapiz-table-head">
                  {[
                    t("fm.students.columns.name"),
                    t("fm.students.columns.email"),
                    t("fm.students.columns.major"),
                    t("fm.students.columns.status"),
                    t("fm.students.columns.actions"),
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-2.5 text-left text-2xs text-txt-4 font-semibold"
                    >
                      {tab === "pending" && h === t("fm.students.columns.name") ? (
                        <span className="flex items-center gap-3">
                          <Checkbox size="sm" checked={selection.allSelected} onChange={selection.toggleAll} aria-label={tCommon("bulkApproval.selectAll")} />
                          {h}
                        </span>
                      ) : h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={5}>
                      <PageLoadingState size="compact" />
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <TableEmptyState
                        glyph="people"
                        message={tab === "pending" ? t("fm.students.pending.empty") : t("students.empty")}
                        description={tab === "pending" ? t("fm.students.pending.emptyDesc") : t("students.emptyDesc")}
                      />
                    </td>
                  </tr>
                ) : tab === "active" ? (
                  filtered.map((s) => (
                    <FMStudentTableRow key={s.id} s={s} onToggleActive={setConfirmToggle} />
                  ))
                ) : (
                  filtered.map((s) => (
                    <FMPendingStudentTableRow
                      key={s.id}
                      s={s}
                      onApprove={setConfirmApprove}
                      onDelete={setConfirmDelete}
                      selected={selection.isSelected(s.id)}
                      onToggleSelect={(row) => selection.toggle(row.id)}
                    />
                  ))
                )}
              </tbody>
            </table>
          </Surface>
        </section>
      </div>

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

      {/* Stays mounted so the panel can animate closed. */}
      <StudentImportDialog isOpen={importOpen} onClose={() => setImportOpen(false)} />
    </>
  );
}

