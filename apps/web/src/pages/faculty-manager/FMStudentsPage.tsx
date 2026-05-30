import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "../../shared/components/shared/PageHeader";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import { UserCheck, UserMinus, Clock } from "../../shared/components/icons";
import { facultyManagerService } from "../../features/facultyManager/services/facultyManagerService";
import { AdminSearchInput } from "../../features/admin/components/AdminSearchInput";
import { InfoBanner } from "../../features/admin/components/InfoBanner";
import { FMStudentTableRow, type FMStudentRow } from "../../features/facultyManager/components/students/FMStudentTableRow";
import { FMStudentSkeletonRows } from "../../features/facultyManager/components/students/FMStudentSkeletonRows";
import { FMPendingStudentTableRow } from "../../features/facultyManager/components/students/FMPendingStudentTableRow";
import { useToast } from "../../shared/hooks/useToast";

type Tab = "active" | "pending";

export default function FMStudentsPage() {
  const { t } = useTranslation("admin");
  const qc = useQueryClient();
  const { showToast } = useToast();
  const [tab, setTab] = useState<Tab>("active");
  const [confirmToggle, setConfirmToggle] = useState<FMStudentRow | null>(null);
  const [confirmApprove, setConfirmApprove] = useState<FMStudentRow | null>(null);
  const [search, setSearch] = useState("");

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

  const isLoading = tab === "active" ? loadingActive : loadingPending;
  const source = tab === "active" ? students : pendingStudents;
  const filtered = search.trim()
    ? source.filter((s) =>
        `${s.firstName} ${s.lastName} ${s.email}`.toLowerCase().includes(search.trim().toLowerCase()),
      )
    : source;

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "active",  label: t("fm.students.pending.tabActive"), count: students.length },
    { key: "pending", label: t("fm.students.pending.tab"),       count: pendingStudents.length },
  ];

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<UserCheck size={18} />}
          title={t("fm.students.title")}
          subtitle={
            tab === "active"
              ? t("fm.students.subtitle", { count: students.length })
              : t("fm.students.pending.subtitle", { count: pendingStudents.length })
          }
        />

        <InfoBanner text={tab === "active" ? t("fm.students.info") : t("fm.students.pending.info")} />

        {/* Tabs */}
        <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl w-fit">
          {tabs.map(({ key, label, count }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                tab === key
                  ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm"
                  : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              }`}
            >
              {key === "active" ? <UserCheck size={14} /> : <Clock size={14} />}
              {label}
              {key === "pending" && count > 0 && (
                <span className="inline-flex items-center justify-center w-4 h-4 text-[9px] rounded-full bg-primary-300/20 text-primary-300">
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>

        <AdminSearchInput
          value={search}
          onChange={setSearch}
          placeholder={t("shared.searchPlaceholder")}
        />

        <section>
          <SectionHeader num="01" title={t("students.section")} />
          <div className="border border-border">
            <table className="w-full text-sm table-collapse">
              <thead className="hidden md:table-header-group">
                <tr className="border-b border-border bg-ink-300">
                  {[
                    t("fm.students.columns.name"),
                    t("fm.students.columns.email"),
                    t("fm.students.columns.major"),
                    t("fm.students.columns.status"),
                    t("fm.students.columns.actions"),
                  ].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <FMStudentSkeletonRows />
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-txt-4 text-sm font-mono">
                      {tab === "pending" ? t("fm.students.pending.empty") : t("students.empty")}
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
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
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
    </Layout>
  );
}
