// Assistant page listing all registered students with search, edit, and password-reset.
import { useState, useDeferredValue, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useStudents,
  useUpdateStudent,
  useResetStudentPassword,
  qk,
} from "../../hooks/useQueries";
import Layout from "../../components/layout/UILayout";
import { Toast } from "../../components/ui/feedback/Toast";
import { PageHeader } from "../../components/shared/PageHeader";
import { SearchInput } from "../../components/shared/SearchInput";
import { EmptyState } from "../../components/shared/EmptyState";
import { StudentTable } from "../../components/students/StudentTable";
import { EditStudentModal } from "../../components/students/EditStudentModal";
import { useToast } from "../../hooks/useToast";
import { SkeletonTable, SkeletonPageHeader } from "../../components/ui/feedback/Skeleton";
import { Student } from "../../models/students/Student";
import { Refresh, Users, ChevronLeft, ChevronRight } from "../../components/icons";
import { ConfirmDialog } from "../../components/ui/modals/ConfirmDialog";
import { Button } from "../../components/ui/forms/Button";

const LIMIT = 10;

export default function StudentsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const { data: pageResult, isLoading, isFetching } = useStudents(page, LIMIT);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const students = pageResult?.data ?? [];
  const totalPages = pageResult?.totalPages ?? 1;
  const total = pageResult?.total ?? 0;

  const updateStudent = useUpdateStudent();
  const resetPassword = useResetStudentPassword();

  const [search, setSearch] = useState("");
  const [confirmStudent, setConfirmStudent] = useState<Student | null>(null);
  const [editStudent, setEditStudent] = useState<Student | null>(null);
  const { toast, showToast } = useToast();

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

  const deferredSearch = useDeferredValue(search);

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

  return (
    <Layout>
      {confirmStudent && (
        <ConfirmDialog
          title="Resetuj lozinku"
          description={
            <>
              Lozinka studenta{" "}
              <span className="font-medium text-gray-800">
                {confirmStudent.firstName} {confirmStudent.lastName}
              </span>{" "}
              biće resetovana na{" "}
              <span className="font-mono font-medium text-gray-800">***REMOVED***</span>.
            </>
          }
          confirmLabel="Potvrdi reset"
          loading={resetPassword.isPending}
          onConfirm={handleResetConfirm}
          onCancel={() => setConfirmStudent(null)}
          icon={<Refresh size={22} className="text-emerald-600" />}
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
              subtitle={`${total} studenata ukupno`}
              action={
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => qc.invalidateQueries({ queryKey: qk.students() })}
                    loading={isFetching}
                    icon={<Refresh size={15} />}
                  >
                    Osveži
                  </Button>
                  <SearchInput
                    value={search}
                    onChange={setSearch}
                    placeholder="Pretražite studente..."
                    className="w-full"
                  />
                </div>
              }
            />

            {filtered.length === 0 ? (
              <EmptyState message="Nema studenata koji odgovaraju pretrazi." />
            ) : (
              <StudentTable
                students={filtered}
                resetting={resetPassword.isPending ? confirmStudent?.id ?? null : null}
                onResetRequest={setConfirmStudent}
                onEditRequest={setEditStudent}
              />
            )}

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2 px-1">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 disabled:opacity-30 transition-colors"
                >
                  <ChevronLeft size={14} />
                </button>
                <span className="text-xs text-primary-500/80">Strana {page} / {totalPages}</span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 disabled:opacity-30 transition-colors"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}

