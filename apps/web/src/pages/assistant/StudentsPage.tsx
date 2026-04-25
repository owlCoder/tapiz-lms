// Assistant page listing all registered students with search, edit, and password-reset.
import { useState, useDeferredValue, useMemo, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useStudents,
  useUpdateStudent,
  useResetStudentPassword,
  useCreateStudent,
  qk,
} from "../../hooks/useQueries";
import Layout from "../../components/layout/UILayout";
import { Toast } from "../../components/ui/feedback/Toast";
import { PageHeader } from "../../components/shared/PageHeader";
import { SearchInput } from "../../components/shared/SearchInput";
import { EmptyState } from "../../components/shared/EmptyState";
import { StudentTable } from "../../components/students/StudentTable";
import { EditStudentModal } from "../../components/students/EditStudentModal";
import { AddStudentModal } from "../../components/students/AddStudentModal";
import { useToast } from "../../hooks/useToast";
import {
  SkeletonTable,
  SkeletonPageHeader,
} from "../../components/ui/feedback/Skeleton";
import { Student } from "../../models/students/Student";
import { Refresh, Users, UserPlus } from "../../components/icons";
import { ConfirmDialog } from "../../components/ui/modals/ConfirmDialog";
import { Button } from "../../components/ui/forms/Button";

const LIMIT = 10;

export default function StudentsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const { data: pageResult, isLoading, isFetching } = useStudents(page, LIMIT);

  // eslint-disable-next-line react-hooks/exhaustive-deps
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

  // Reset page when search changes (to avoid showing empty page)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1);
  }, [search]);

  const handleResetConfirm = async () => {
    if (!confirmStudent) return;
    resetPassword.mutate(confirmStudent.id, {
      onSuccess: (data) => {
        showToast(data.message, true);
        setConfirmStudent(null);
      },
      onError: (err: unknown) => {
        const axiosErr = err as import("axios").AxiosError<{
          message?: string;
        }>;
        showToast(
          axiosErr.response?.data?.message ?? "Greška pri resetovanju",
          false,
        );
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
          const axiosErr = err as import("axios").AxiosError<{
            message?: string;
          }>;
          showToast(
            axiosErr.response?.data?.message ?? "Greška pri ažuriranju",
            false,
          );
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
        const axiosErr = err as import("axios").AxiosError<{
          message?: string;
        }>;
        showToast(
          axiosErr.response?.data?.message ?? "Greška pri dodavanju studenta",
          false,
        );
      },
    });
  };

  const deferredSearch = useDeferredValue(search);

  // Filter current page's students (client-side search within page)
  const filtered = useMemo(
    () =>
      students.filter((s) => {
        const q = deferredSearch.toLowerCase();
        return (
          s.lastName.toLowerCase().includes(q) ||
          s.firstName.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          String(s.indexNumber).includes(q)
        );
      }),
    [students, deferredSearch],
  );

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };

  // Hide pagination when search is active (since we only show current page subset)
  const showPagination = !search && totalPages > 1;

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
              biće resetovana na{" "}
              <span className="font-mono font-medium text-gray-800">
                {import.meta.env.VITE_DEFAULT_STUDENT_PASSWORD}
              </span>
              .
            </>
          }
          confirmLabel="Potvrdi reset"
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

      <div
        className="space-y-5"
        style={{ animation: "var(--animate-fade-in-up)" }}
      >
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
                  ? `${filtered.length} rezultata na trenutnoj strani`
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
                      onClick={() =>
                        qc.invalidateQueries({ queryKey: qk.students() })
                      }
                      loading={isFetching}
                      icon={<Refresh size={15} />}
                      className="flex-1 sm:flex-initial"
                    >
                      Osvežavanje&nbsp;liste
                    </Button>
                  </div>
                  <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Pretražite studente..."
                    className="w-full sm:w-80"
                  />
                </div>
              }
            />

            {addStudentOpen && (
              <AddStudentModal
                saving={createStudent.isPending}
                onSave={handleAddStudent}
                onCancel={() => setAddStudentOpen(false)}
              />
            )}

            {filtered.length === 0 ? (
              <EmptyState message="Nema studenata koji odgovaraju pretrazi." />
            ) : (
              <div key={page} className="animate-fade-in-up">
                <StudentTable
                  students={filtered}
                  resetting={
                    resetPassword.isPending
                      ? (confirmStudent?.id ?? null)
                      : null
                  }
                  onResetRequest={setConfirmStudent}
                  onEditRequest={setEditStudent}
                  page={page}
                  pageSize={LIMIT}
                  totalItems={search ? filtered.length : total}
                  onPageChange={handlePageChange}
                  showPagination={showPagination}
                />
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
