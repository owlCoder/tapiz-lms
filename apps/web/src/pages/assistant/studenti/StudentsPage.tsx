import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import Layout from "../../../shared/components/layout/UILayout";
import { InfoBanner } from "../../../shared/components/shared/InfoBanner";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { SearchInput } from "../../../shared/components/shared/SearchInput";
import { EmptyState } from "../../../shared/components/shared/EmptyState";
import { Button } from "../../../shared/components/ui/forms/Button";
import { SkeletonPageHeader } from "../../../shared/components/ui/skeleton/page-skeletons";
import { SkeletonTable } from "../../../shared/components/ui/skeleton/TableSkeletons";
import { Refresh, Users, UserPlus } from "../../../shared/components/icons";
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
      <StudentsPageDialogs
        confirmApprove={actions.confirmApprove}
        approveLoading={actions.approveStudent.isPending}
        onApproveConfirm={actions.handleApproveConfirm}
        onApproveCancel={() => actions.setConfirmApprove(null)}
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
              icon={<Users size={18} className="mt-1 text-primary-600" />}
              subtitle={
                search
                  ? t("studentsPage.subtitleSearch", { count: total, search })
                  : t("studentsPage.subtitleAll", { count: total })
              }
              action={
                <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
                  <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                    <Button
                      variant="primary"
                      onClick={() => actions.setAddStudentOpen(true)}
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
            {actions.addStudentOpen && (
              <AddStudentModal
                saving={actions.createStudent.isPending}
                onSave={actions.handleAddStudent}
                onCancel={() => actions.setAddStudentOpen(false)}
              />
            )}
            <StudentsPageTabs tab={tab} pendingCount={pendingRows.length} onChange={setTab} />

            {tab === "pending" ? (
              loadingPending ? (
                <SkeletonTable rows={4} cols={5} />
              ) : pendingRows.length === 0 ? (
                <EmptyState message={t("studentsPage.pendingEmpty")} />
              ) : (
                <PendingStudentsTable students={pendingRows} onApprove={actions.setConfirmApprove} />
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
