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
import { EditStudentModal } from "../../components/students/EditStudentModal";
import { Button } from "../../components/ui/Button";
import { useToast } from "../../hooks/useToast";
import * as Icon from "../../components/icons";
import { SkeletonTable, SkeletonPageHeader } from "../../components/ui/Skeleton";
import { Student } from "../../models/students/Student";
import { Users } from "../../components/icons";

export default function StudentsPage() {
  const [students, setStudents]         = useState<Student[]>([]);
  const [search, setSearch]             = useState("");
  const [loading, setLoading]           = useState(true);
  const [refreshing, setRefreshing]     = useState(false);
  const [resetting, setResetting]       = useState<number | null>(null);
  const [saving, setSaving]             = useState(false);
  const [confirmStudent, setConfirmStudent] = useState<Student | null>(null);
  const [editStudent, setEditStudent]   = useState<Student | null>(null);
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

  const handleEditSave = async (data: Partial<Student>) => {
    if (!editStudent) return;
    setSaving(true);
    try {
      const res = await studentService.update(editStudent.id, data);
      setStudents((prev) => prev.map((s) => s.id === editStudent.id ? { ...s, ...res.data } : s));
      showToast("Podaci studenta su uspešno ažurirani", true);
      setEditStudent(null);
    } catch (err: unknown) {
      const axiosErr = err as import("axios").AxiosError<{ message?: string }>;
      showToast(axiosErr.response?.data?.message ?? "Greška pri ažuriranju", false);
    } finally {
      setSaving(false);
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
          icon={<Icon.Refresh size={22} className="text-amber-600" />}
        />
      )}
      {editStudent && (
        <EditStudentModal
          student={editStudent}
          saving={saving}
          onSave={handleEditSave}
          onCancel={() => setEditStudent(null)}
        />
      )}
      {toast && <Toast message={toast.message} ok={toast.ok} />}

      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        {loading ? (
          <>
            <SkeletonPageHeader />
            <SkeletonTable rows={8} cols={5} />
          </>
        ) : (
        <>
        <PageHeader
          title="Registrovani studenti"
          icon={<Users size={18} className="text-primary-600 mt-1" />}
          subtitle={`${students.length} studenata ukupno`}
          action={
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                onClick={() => loadStudents(true)}
                loading={refreshing}
                icon={<Icon.Refresh size={15} />}
              >
                Osveži
              </Button>
              <SearchInput value={search} onChange={setSearch} placeholder="Pretraži studente..." className="sm:w-64" />
            </div>
          }
        />

        {filtered.length === 0 ? (
          <EmptyState message="Nema studenata koji odgovaraju pretrazi." />
        ) : (
          <StudentTable
            students={filtered}
            resetting={resetting}
            onResetRequest={setConfirmStudent}
            onEditRequest={setEditStudent}
          />
        )}
        </>
        )}
      </div>
    </Layout>
  );
}
