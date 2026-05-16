import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import { useStudents, useUpdateStudent, useResetStudentPassword, useCreateStudent } from "../../../features/students/hooks/useStudentQueries";
import { qk } from "../../../shared/queryKeys";
import Layout from "../../../shared/components/layout/UILayout";
import { Toast } from "../../../shared/components/ui/feedback/Toast";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { SearchInput } from "../../../shared/components/shared/SearchInput";
import { EmptyState } from "../../../shared/components/shared/EmptyState";
import { StudentTable } from "../../../features/students/components/StudentTable";
import { EditStudentModal } from "../../../features/students/components/EditStudentModal";
import { AddStudentModal } from "../../../features/students/components/AddStudentModal";
import { useToast } from "../../../shared/hooks/useToast";
import { Student } from "../../../shared/models/Student";
import { Refresh, Users, UserPlus, Info } from "../../../shared/components/icons";
import { ConfirmDialog } from "../../../shared/components/ui/modals/ConfirmDialog";
import { Button } from "../../../shared/components/ui/forms/Button";
import { SkeletonPageHeader } from "../../../shared/components/ui/skeleton/PageSkeletons";
import { SkeletonTable } from "../../../shared/components/ui/skeleton/TableSkeletons";

const LIMIT = 12;

export default function StudentsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<string | undefined>(undefined);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const debouncedSearch = useDebounce(search, 1500);

  const { data: pageResult, isLoading, isFetching } = useStudents(page, LIMIT, debouncedSearch, undefined, undefined, sortField, sortDir);

  const students = pageResult?.data ?? [];
  const totalPages = pageResult?.totalPages ?? 1;
  const total = pageResult?.total ?? 0;

  const updateStudent = useUpdateStudent();
  const resetPassword = useResetStudentPassword();
  const createStudent = useCreateStudent();

  const [confirmStudent, setConfirmStudent] = useState<Student | null>(null);
  const [editStudent, setEditStudent] = useState<Student | null>(null);
  const [addStudentOpen, setAddStudentOpen] = useState(false);
  const { toast, showToast } = useToast();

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
    resetPassword.mutate(confirmStudent.id, {
      onSuccess: (data) => {
        showToast(data.message, true);
        setConfirmStudent(null);
      },
      onError: (err: unknown) => {
        const axiosErr = err as import("axios").AxiosError<{ message?: string }>;
        showToast(axiosErr.response?.data?.message ?? "Greška pri resetovanju", false);
        setConfirmStudent(null);
      },
    });
  };

  const handleEditSave = (data: Partial<Student>) => {
    if (!editStudent) return;
    updateStudent.mutate(
      { id: editStudent.id, data },
      {
        onSuccess: () => {
          showToast("Podaci studenta su uspešno ažurirani", true);
          setEditStudent(null);
        },
        onError: (err: unknown) => {
          const axiosErr = err as import("axios").AxiosError<{ message?: string }>;
          showToast(axiosErr.response?.data?.message ?? "Greška pri ažuriranju", false);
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
        showToast("Student je uspešno dodat", true);
        setAddStudentOpen(false);
      },
      onError: (err: unknown) => {
        const axiosErr = err as import("axios").AxiosError<{ message?: string }>;
        showToast(axiosErr.response?.data?.message ?? "Greška pri dodavanju studenta", false);
      },
    });
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  const showPagination = totalPages > 1;

  return (
    <Layout wide>
      {confirmStudent && (
        <ConfirmDialog
          title="Resetovanje lozinke"
          description={
            <>
              Lozinka studenta{" "}
              <span className="font-medium text-gray-800">
                {confirmStudent.firstName} {confirmStudent.lastName}
              </span>{" "}
              bice resetovana na{" "}
              <span className="font-mono font-medium text-gray-800">
                {import.meta.env.VITE_DEFAULT_STUDENT_PASSWORD}
              </span>
              .
            </>
          }
          confirmLabel="Potvrdi"
          loading={resetPassword.isPending}
          onConfirm={handleResetConfirm}
          onCancel={() => setConfirmStudent(null)}
          icon={<Refresh size={22} />}
        />
      )}
      {editStudent && (
        <EditStudentModal
          student={editStudent}
          saving={updateStudent.isPending}
          onSave={handleEditSave}
          onCancel={() => setEditStudent(null)}
        />
      )}
      {toast && <Toast message={toast.message} ok={toast.ok} />}

      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        {isLoading ? (
          <>
            <SkeletonPageHeader />
            <SkeletonTable rows={8} cols={5} />
          </>
        ) : (
          <>
            <PageHeader
              title="Registrovani studenti"
              icon={<Users size={18} className="text-primary-600 mt-1" />}
              subtitle={
                search
                  ? `${total} rezultata za upit "${search}"`
                  : `${total} studenata ukupno`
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
                      Novi&nbsp;student
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => qc.invalidateQueries({ queryKey: qk.students() })}
                      loading={isFetching}
                      icon={<Refresh size={15} />}
                      className="flex-1 sm:flex-initial"
                    >
                      Osvežavanje&nbsp;liste
                    </Button>
                  </div>
                  <SearchInput
                    value={search}
                    onChange={handleSearchChange}
                    placeholder="Pretražite studente..."
                    className="w-full sm:w-80"
                  />
                </div>
              }
            />

            <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-primary-50 border border-primary-100 text-xs text-primary-700">
              <Info size={14} className="shrink-0 mt-0.5" />
              <p>
                Pregled svih registrovanih studenata sa mogucnošcu pretrage, izmene podataka, dodavanja novih studenata
                i resetovanja lozinke.
              </p>
            </div>

            {addStudentOpen && (
              <AddStudentModal
                saving={createStudent.isPending}
                onSave={handleAddStudent}
                onCancel={() => setAddStudentOpen(false)}
              />
            )}

            {students.length === 0 ? (
              <EmptyState message="Nema studenata koji odgovaraju pretrazi." />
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
      </div>
    </Layout>
  );
}