import { useState, useCallback } from "react";
import { InfoBanner } from "../../../shared/components/shared/InfoBanner";
import { BaseModal } from "../../../shared/components/ui/modals/BaseModal";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import { useStudents, useUpdateStudent, useResetStudentPassword, useCreateStudent, usePendingStudents, useApproveStudent } from "../../../features/students/hooks/useStudentQueries";
import { qk } from "../../../shared/queryKeys";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { SearchInput } from "../../../shared/components/shared/SearchInput";
import { EmptyState } from "../../../shared/components/shared/EmptyState";
import { AddStudentModal, EditStudentModal, StudentTable } from "../../../features/students/components";
import { useToast } from "../../../shared/hooks/useToast";
import { Student } from "../../../shared/models/Student";
import { Refresh, Users, UserPlus, UserCheck, Clock } from "../../../shared/components/icons";
import { ConfirmDialog } from "../../../shared/components/ui/modals/ConfirmDialog";
import { Button } from "../../../shared/components/ui/forms/Button";
import { SkeletonPageHeader } from "../../../shared/components/ui/skeleton/page-skeletons";
import { SkeletonTable } from "../../../shared/components/ui/skeleton/TableSkeletons";
import { FMPendingStudentTableRow } from "../../../features/facultyManager/components/students/FMPendingStudentTableRow";
import type { FMStudentRow } from "../../../features/facultyManager/components/students/FMStudentTableRow";

const LIMIT = 12;

export default function StudentsPage() {
  const { t } = useTranslation("subjects");
  const qc = useQueryClient();
  const [tab, setTab] = useState<"active" | "pending">("active");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<string | undefined>(undefined);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const debouncedSearch = useDebounce(search, 1500);

  const { data: pageResult, isLoading, isFetching } = useStudents(page, LIMIT, debouncedSearch, undefined, undefined, sortField, sortDir);
  const { data: pendingStudents = [], isLoading: loadingPending } = usePendingStudents();

  const students = pageResult?.data ?? [];
  const totalPages = pageResult?.totalPages ?? 1;
  const total = pageResult?.total ?? 0;

  const updateStudent = useUpdateStudent();
  const resetPassword = useResetStudentPassword();
  const createStudent = useCreateStudent();
  const approveStudent = useApproveStudent();

  const [confirmStudent, setConfirmStudent] = useState<Student | null>(null);
  const [confirmApprove, setConfirmApprove] = useState<FMStudentRow | null>(null);
  const [editStudent, setEditStudent] = useState<Student | null>(null);
  const [addStudentOpen, setAddStudentOpen] = useState(false);
  const [resetResult, setResetResult] = useState<{ student: Student; temporaryPassword: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("asc");
    }
    setPage(1);
  };

  const handleResetConfirm = async () => {
    if (!confirmStudent) return;
    const student = confirmStudent;
    resetPassword.mutate(student.id, {
      onSuccess: (data) => {
        setConfirmStudent(null);
        setResetResult({ student, temporaryPassword: data.temporaryPassword });
        setCopied(false);
      },
      onError: (err: unknown) => {
        const axiosErr = err as import("axios").AxiosError<{ message?: string }>;
        showToast(axiosErr.response?.data?.message ?? t("studentsPage.toastResetError"), false);
        setConfirmStudent(null);
      },
    });
  };

  const handleCopyPassword = useCallback(() => {
    if (!resetResult) return;
    navigator.clipboard.writeText(resetResult.temporaryPassword).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [resetResult]);

  const handleEditSave = (data: Partial<Student>) => {
    if (!editStudent) return;
    updateStudent.mutate(
      { id: editStudent.id, data },
      {
        onSuccess: () => {
          showToast(t("studentsPage.toastUpdated"), true);
          setEditStudent(null);
        },
        onError: (err: unknown) => {
          const axiosErr = err as import("axios").AxiosError<{ message?: string }>;
          showToast(axiosErr.response?.data?.message ?? t("studentsPage.toastUpdateError"), false);
        },
      },
    );
  };

  const handleAddStudent = (data: {
    smer: string;
    indexNumber: number;
    enrollmentYear: number;
    lastName: string;
    firstName: string;
    email: string;
    password: string;
  }) => {
    createStudent.mutate(data, {
      onSuccess: () => {
        showToast(t("studentsPage.toastAdded"), true);
        setAddStudentOpen(false);
      },
      onError: (err: unknown) => {
        const axiosErr = err as import("axios").AxiosError<{ message?: string }>;
        showToast(axiosErr.response?.data?.message ?? t("studentsPage.toastAddError"), false);
      },
    });
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const showPagination = totalPages > 1;

  return (
    <Layout wide>
      {confirmApprove && (
        <ConfirmDialog
          title={t("studentsPage.approveTitle", { firstName: confirmApprove.firstName, lastName: confirmApprove.lastName })}
          description={t("studentsPage.approveDesc")}
          confirmLabel={t("studentsPage.approveLabel")}
          danger={false}
          icon={<UserCheck size={16} />}
          loading={approveStudent.isPending}
          onConfirm={() =>
            approveStudent.mutate(confirmApprove.id, {
              onSuccess: () => {
                showToast(t("studentsPage.approveSuccess"), true);
                setConfirmApprove(null);
              },
            })
          }
          onCancel={() => setConfirmApprove(null)}
        />
      )}
      {confirmStudent && (
        <ConfirmDialog
          title={t("studentsPage.resetTitle")}
          description={t("studentsPage.resetDesc", { name: `${confirmStudent.firstName} ${confirmStudent.lastName}` })}
          confirmLabel={t("studentsPage.resetConfirm")}
          loading={resetPassword.isPending}
          onConfirm={handleResetConfirm}
          onCancel={() => setConfirmStudent(null)}
          icon={<Refresh size={22} />}
        />
      )}
      {resetResult && (
        <BaseModal
          isOpen
          onClose={() => setResetResult(null)}
          title={t("studentsPage.resetSuccessTitle")}
          icon={<Refresh size={22} />}
          xShown
          size="sm"
        >
          <div className="space-y-4">
            <p className="text-sm text-ink-600">
              {t("studentsPage.resetSuccessDesc", {
                name: `${resetResult.student.firstName} ${resetResult.student.lastName}`,
              })}
            </p>
            <div className="flex items-center gap-2 rounded-md border border-border bg-ink-100 px-3 py-2">
              <code className="flex-1 select-all font-mono text-sm text-primary-400 break-all">
                {resetResult.temporaryPassword}
              </code>
              <Button variant="secondary" onClick={handleCopyPassword} className="shrink-0">
                {copied ? t("studentsPage.resetPasswordCopied") : t("studentsPage.resetPasswordCopy")}
              </Button>
            </div>
            <div className="flex justify-end">
              <Button variant="primary" onClick={() => setResetResult(null)}>
                {t("studentsPage.resetPasswordClose")}
              </Button>
            </div>
          </div>
        </BaseModal>
      )}
      {editStudent && (
        <EditStudentModal
          student={editStudent}
          saving={updateStudent.isPending}
          onSave={handleEditSave}
          onCancel={() => setEditStudent(null)}
        />
      )}

      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        {isLoading ? (
          <>
            <SkeletonPageHeader />
            <SkeletonTable rows={8} cols={5} />
          </>
        ) : (
          <>
            <PageHeader
              title={t("studentsPage.title")}
              icon={<Users size={18} className="text-primary-600 mt-1" />}
              subtitle={
                search
                  ? t("studentsPage.subtitleSearch", { count: total, search })
                  : t("studentsPage.subtitleAll", { count: total })
              }
              action={
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                    <Button
                      variant="primary"
                      onClick={() => setAddStudentOpen(true)}
                      icon={<UserPlus size={15} />}
                      className="flex-1 sm:flex-initial"
                    >
                      {t("studentsPage.newStudent")}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => qc.invalidateQueries({ queryKey: qk.students() })}
                      loading={isFetching}
                      icon={<Refresh size={15} />}
                      className="flex-1 sm:flex-initial"
                    >
                      {t("studentsPage.refresh")}
                    </Button>
                  </div>
                  <SearchInput
                    value={search}
                    onChange={handleSearchChange}
                    placeholder={t("studentsPage.searchPlaceholder")}
                    className="w-full sm:w-80"
                  />
                </div>
              }
            />

            <InfoBanner text={tab === "active" ? t("studentsPage.info") : t("studentsPage.pendingInfo")} />

            {/* Tabs */}
            <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl w-fit">
              {(["active", "pending"] as const).map((key) => (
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
                  {key === "active" ? t("studentsPage.activeTab") : t("studentsPage.pendingTab")}
                  {key === "pending" && pendingStudents.length > 0 && (
                    <span className="inline-flex items-center justify-center w-4 h-4 text-[9px] rounded-full bg-primary-300/20 text-primary-300">
                      {pendingStudents.length}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {tab === "pending" ? (
              loadingPending ? (
                <SkeletonTable rows={4} cols={5} />
              ) : pendingStudents.length === 0 ? (
                <EmptyState message={t("studentsPage.pendingEmpty")} />
              ) : (
                <div className="border border-border">
                  <table className="w-full text-sm">
                    <thead className="hidden md:table-header-group">
                      <tr className="border-b border-border bg-ink-300">
                        {["IME I PREZIME", "E-MAIL", "SMER / INDEKS", "STATUS", t("studentsPage.approveLabel").toUpperCase()].map((h) => (
                          <th key={h} className="px-4 py-2.5 text-left font-mono text-[9px] tracking-[.12em] text-txt-4 font-semibold">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {pendingStudents.map((s) => (
                        <FMPendingStudentTableRow
                          key={s.id}
                          s={s as FMStudentRow}
                          onApprove={(row) => setConfirmApprove(row)}
                        />
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : (
            <>
            {addStudentOpen && (
              <AddStudentModal
                saving={createStudent.isPending}
                onSave={handleAddStudent}
                onCancel={() => setAddStudentOpen(false)}
              />
            )}

            {students.length === 0 ? (
              <EmptyState message={t("studentsPage.empty")} />
            ) : (
              <div className="animate-fade-in-up">
                <StudentTable
                  students={students}
                  resetting={resetPassword.isPending ? (confirmStudent?.id ?? null) : null}
                  onResetRequest={setConfirmStudent}
                  onEditRequest={setEditStudent}
                  page={page}
                  pageSize={LIMIT}
                  totalItems={total}
                  onPageChange={handlePageChange}
                  showPagination={showPagination}
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                />
              </div>
            )}
            </>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
