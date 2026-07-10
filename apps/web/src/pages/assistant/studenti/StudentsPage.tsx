import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import Layout from "../../../shared/components/layout/UILayout";
import { InfoBanner } from "@tapizlabs/ui";
import { PageHeader } from "@tapizlabs/ui";
import { SearchInput } from "../../../shared/components/shared/SearchInput";
import { EmptyState } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { SkeletonPageHeader } from "@tapizlabs/ui";
import { SkeletonTable } from "@tapizlabs/ui";
import { RefreshCw, Users, UserPlus } from "@tapizlabs/ui";
import { qk } from "../../../shared/queryKeys";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import { AddStudentModal, useStudents, usePendingStudents, StudentTable } from "../../../features/students";
import type { FMStudentRow } from "../../../features/facultyManager";
import {
  useStudentsPageActions,
  StudentsPageDialogs,
  StudentsPageTabs,
  PendingStudentsTable,
} from "./students-page";

const LIMIT = 12;

export default function StudentsPage() {
  const { t } = useTranslation("subjects");
  const qc = useQueryClient();
  const actions = useStudentsPageActions();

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
  const pendingRows = pendingStudents as FMStudentRow[];

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDir((direction) => (direction === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("asc");
    }

    setPage(1);
  };

  return (
    <Layout wide>
      <AddStudentModal
        isOpen={actions.addStudentOpen}
        saving={actions.createStudent.isPending}
        onSave={actions.handleAddStudent}
        onCancel={() => actions.setAddStudentOpen(false)}
      />

      <StudentsPageDialogs
        confirmApprove={actions.confirmApprove}
        approveLoading={actions.approveStudent.isPending}
        onApproveConfirm={actions.handleApproveConfirm}
        onApproveCancel={() => actions.setConfirmApprove(null)}
        confirmDelete={actions.confirmDelete}
        deleteLoading={actions.deleteStudent.isPending}
        onDeleteConfirm={actions.handleDeleteConfirm}
        onDeleteCancel={() => actions.setConfirmDelete(null)}
        confirmStudent={actions.confirmStudent}
        resetLoading={actions.resetPassword.isPending}
        onResetConfirm={actions.handleResetConfirm}
        onResetCancel={() => actions.setConfirmStudent(null)}
        resetResult={actions.resetResult}
        copied={actions.copied}
        onCopyPassword={actions.handleCopyPassword}
        onCloseResetResult={() => actions.setResetResult(null)}
        editStudent={actions.editStudent}
        updateLoading={actions.updateStudent.isPending}
        onEditSave={actions.handleEditSave}
        onEditCancel={() => actions.setEditStudent(null)}
      />

      <div className="space-y-5 animate-fade-in-up">
        {isLoading ? (
          <>
            <SkeletonPageHeader />
            <SkeletonTable rows={8} cols={5} />
          </>
        ) : (
          <>
            <PageHeader
              title={t("studentsPage.title")}
              icon={<Users size={18} className="mt-1 text-primary-300" />}
              subtitle={
                search
                  ? t("studentsPage.subtitleSearch", { count: total, search })
                  : t("studentsPage.subtitleAll", { count: total })
              }
            />

            <InfoBanner text={tab === "active" ? t("studentsPage.info") : t("studentsPage.pendingInfo")} />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StudentsPageTabs tab={tab} activeCount={total} pendingCount={pendingRows.length} onChange={setTab} />
              <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
                <Button
                  variant="primary"
                  onClick={() => actions.setAddStudentOpen(true)}
                  icon={<UserPlus size={15} />}
                >
                  {t("studentsPage.newStudent")}
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => qc.invalidateQueries({ queryKey: qk.students() })}
                  loading={isFetching}
                  icon={<RefreshCw size={15} />}
                >
                  {t("studentsPage.refresh")}
                </Button>
              </div>
            </div>

            {tab === "active" && (
              <SearchInput
                value={search}
                onChange={handleSearchChange}
                placeholder={t("studentsPage.searchPlaceholder")}
                className="w-full sm:w-96"
              />
            )}

            {tab === "pending" ? (
              loadingPending ? (
                <SkeletonTable rows={4} cols={5} />
              ) : pendingRows.length === 0 ? (
                <EmptyState message={t("studentsPage.pendingEmpty")} />
              ) : (
                <PendingStudentsTable students={pendingRows} onApprove={actions.setConfirmApprove} onDelete={actions.setConfirmDelete} />
              )
            ) : students.length === 0 ? (
              <EmptyState message={t("studentsPage.empty")} />
            ) : (
              <div className="animate-fade-in-up">
                <StudentTable
                  students={students}
                  resetting={actions.resetPassword.isPending ? (actions.confirmStudent?.id ?? null) : null}
                  onResetRequest={actions.setConfirmStudent}
                  onEditRequest={actions.setEditStudent}
                  page={page}
                  pageSize={LIMIT}
                  totalItems={total}
                  onPageChange={setPage}
                  showPagination={totalPages > 1}
                  sortField={sortField}
                  sortDir={sortDir}
                  onSort={handleSort}
                />
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}


