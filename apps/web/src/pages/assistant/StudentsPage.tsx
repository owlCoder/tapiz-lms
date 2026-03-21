import { useEffect, useState } from "react";
import { studentService } from "../../services/studentService";
import { authService } from "../../services/authService";
import Layout from "../../components/Layout";
import { Toast } from "../../components/ui/Toast";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { PageHeader } from "../../components/shared/PageHeader";
import { SearchInput } from "../../components/shared/SearchInput";
import { EmptyState } from "../../components/shared/EmptyState";
import { StudentTable } from "../../components/students/StudentTable";
import { useToast } from "../../hooks/useToast";
import type { Student } from "../../types";

const ResetPasswordIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="text-amber-600">
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" />
  </svg>
);

const RefreshIcon = ({ spinning }: { spinning: boolean }) => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    className={spinning ? "animate-spin" : ""}>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" />
  </svg>
);

export default function StudentsPage() {
  const [students, setStudents]         = useState<Student[]>([]);
  const [search, setSearch]             = useState("");
  const [loading, setLoading]           = useState(true);
  const [refreshing, setRefreshing]     = useState(false);
  const [resetting, setResetting]       = useState<number | null>(null);
  const [confirmStudent, setConfirmStudent] = useState<Student | null>(null);
  const { toast, showToast }            = useToast();

  const loadStudents = (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    studentService.getAll()
      .then((r) => setStudents(r.data))
      .finally(() => { setLoading(false); setRefreshing(false); });
  };

  useEffect(() => { loadStudents(); }, []);

  const handleResetConfirm = async () => {
    if (!confirmStudent) return;
    setResetting(confirmStudent.id);
    try {
      const res = await authService.resetStudentPassword(confirmStudent.id);
      showToast(res.data.message, true);
    } catch (err: unknown) {
      const axiosErr = err as import("axios").AxiosError<{ message?: string }>;
      showToast(axiosErr.response?.data?.message ?? "Greška pri resetovanju", false);
    } finally {
      setResetting(null);
      setConfirmStudent(null);
    }
  };

  const filtered = students.filter((s) => {
    const q = search.toLowerCase();
    return s.lastName.toLowerCase().includes(q) || s.firstName.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) || String(s.indexNumber).includes(q);
  });

  return (
    <Layout>
      {confirmStudent && (
        <ConfirmDialog
          title="Resetuj lozinku"
          description={<>Lozinka studenta <span className="font-medium text-gray-800">{confirmStudent.firstName} {confirmStudent.lastName}</span> biće resetovana na <span className="font-mono font-medium text-gray-800">***REMOVED***</span>.</>}
          confirmLabel="Potvrdi reset"
          loading={resetting === confirmStudent.id}
          onConfirm={handleResetConfirm}
          onCancel={() => setConfirmStudent(null)}
          icon={<ResetPasswordIcon />}
        />
      )}
      {toast && <Toast message={toast.message} ok={toast.ok} />}

      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          title="Registrovani studenti"
          subtitle={`${students.length} studenata ukupno`}
          action={
            <div className="flex items-center gap-2">
              <button
                onClick={() => loadStudents(true)}
                disabled={refreshing}
                title="Osveži listu studenata"
                className="inline-flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600 hover:text-primary-700 hover:border-primary-300 hover:bg-primary-50 transition-colors disabled:opacity-50"
              >
                <RefreshIcon spinning={refreshing} />
                Osveži
              </button>
              <SearchInput value={search} onChange={setSearch} placeholder="Pretraži studente..." className="sm:w-64" />
            </div>
          }
        />

        {loading ? (
          <EmptyState loading />
        ) : filtered.length === 0 ? (
          <EmptyState message="Nema studenata koji odgovaraju pretrazi." />
        ) : (
          <StudentTable students={filtered} resetting={resetting} onResetRequest={setConfirmStudent} />
        )}
      </div>
    </Layout>
  );
}
