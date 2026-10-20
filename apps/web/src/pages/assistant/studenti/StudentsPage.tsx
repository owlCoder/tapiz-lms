import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { InfoBanner, Surface } from "@tapizlabs/ui";

import { SearchInput } from "../../../shared/components/shared/SearchInput";
import { Button } from "@tapizlabs/ui";
import { RefreshCw, Users, UserPlus } from "@tapizlabs/ui";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { TableEmptyState } from "../../../shared/components/shared/TableEmptyState";
import { qk } from "../../../shared/queryKeys";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import { AddStudentModal, BulkApproveStudents, useStudents, usePendingStudents, usePendingSelection, StudentTable } from "../../../features/students";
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
  const pendingIds = useMemo(() => pendingRows.map((row) => row.id), [pendingRows]);
  const selection = usePendingSelection(pendingIds);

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
    <>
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
          <PageLoadingState />
        ) : (
          <>
            <PageHeader
              title={t("studentsPage.title")}
              icon={<Users size={18} />}
              subtitle={
                search
                  ? t("studentsPage.subtitleSearch", { count: total, search })
                  : t("studentsPage.subtitleAll", { count: total })
              }
              action={(
                <Button
                  variant="primary"
                  onClick={() => actions.setAddStudentOpen(true)}
                  icon={<UserPlus size={15} />}
                >
                  {t("studentsPage.newStudent")}
                </Button>
              )}
              aside={<InfoBanner text={tab === "active" ? t("studentsPage.info") : t("studentsPage.pendingInfo")} />}
            />

            <Surface padding="md" className="relative flex flex-col gap-4 overflow-hidden">
              <div className="relative flex flex-wrap items-center justify-between gap-3">
                <StudentsPageTabs tab={tab} activeCount={total} pendingCount={pendingRows.length} onChange={setTab} />
                <Button
                  variant="secondary"
                  onClick={() => qc.invalidateQueries({ queryKey: qk.students() })}
                  loading={isFetching}
                  icon={<RefreshCw size={15} />}
                >
                  {t("studentsPage.refresh")}
                </Button>
              </div>

              {tab === "active" && (
                <SearchInput
                  value={search}
                  onChange={handleSearchChange}
                  placeholder={t("studentsPage.searchPlaceholder")}
                  wrapperClassName="relative w-full sm:max-w-md"
                />
              )}
            </Surface>

            {tab === "pending" ? (
              loadingPending ? (
                <PageLoadingState />
              ) : pendingRows.length === 0 ? (
                <Surface padding="none" className="overflow-hidden">
                  <TableEmptyState surface={false} glyph="people" message={t("studentsPage.pendingEmpty")} />
                </Surface>
              ) : (
                <div className="flex flex-col gap-3">
                  <BulkApproveStudents students={pendingRows} selection={selection} />
                  <PendingStudentsTable students={pendingRows} selection={selection} onApprove={actions.setConfirmApprove} onDelete={actions.setConfirmDelete} />
                </div>
              )
            ) : students.length === 0 ? (
              <Surface padding="none" className="overflow-hidden">
                <TableEmptyState surface={false} glyph="people" message={t("studentsPage.empty")} />
              </Surface>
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
    </>
  );
}
