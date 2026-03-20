import { useEffect, useState } from "react";
import { studentService } from "../services/studentService";
import { authService } from "../services/authService";
import Layout from "../components/Layout";
import { Toast } from "../components/ui/Toast";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { Spinner } from "../components/ui/Spinner";
import { useToast } from "../hooks/useToast";
import type { Student } from "../types";

const SearchIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
  </svg>
);

const ResetIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

const ResetPasswordIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="text-amber-600">
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

export default function AssistantStudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState<number | null>(null);
  const [confirmStudent, setConfirmStudent] = useState<Student | null>(null);
  const { toast, showToast } = useToast();

  useEffect(() => {
    studentService.getAll()
      .then((r) => setStudents(r.data))
      .finally(() => setLoading(false));
  }, []);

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
    return (
      s.lastName.toLowerCase().includes(q) ||
      s.firstName.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      String(s.indexNumber).includes(q)
    );
  });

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
          loading={resetting === confirmStudent.id}
          onConfirm={handleResetConfirm}
          onCancel={() => setConfirmStudent(null)}
          icon={<ResetPasswordIcon />}
        />
      )}

      {toast && <Toast message={toast.message} ok={toast.ok} />}

      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Registrovani studenti</h2>
            <p className="text-sm text-gray-400">{students.length} studenata ukupno</p>
          </div>
          <div className="relative sm:w-64">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              <SearchIcon />
            </span>
            <input
              type="text"
              className="input-field pl-9"
              placeholder="Pretraži studente..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="text-center text-gray-400 py-12">
            <Spinner className="mx-auto mb-2" />
            Učitavanje...
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center text-gray-400 py-12">
            Nema studenata koji odgovaraju pretrazi.
          </div>
        ) : (
          <div className="card overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Indeks</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Ime i prezime</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider hidden sm:table-cell">Smer</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider hidden md:table-cell">Upis</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider hidden lg:table-cell">Email</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Akcije</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((s) => (
                    <tr key={s.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="px-4 py-3 font-mono text-sm font-medium text-gray-700">{s.indexNumber}</td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-gray-900">{s.lastName} {s.firstName}</span>
                        <p className="text-xs text-gray-400 lg:hidden mt-0.5">{s.email}</p>
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell">
                        <span className="px-2 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-medium">{s.smer}</span>
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-sm hidden md:table-cell">{s.enrollmentYear}</td>
                      <td className="px-4 py-3 text-gray-400 hidden lg:table-cell text-xs font-mono">{s.email}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                          s.isActive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-600"
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${s.isActive ? "bg-emerald-500" : "bg-red-400"}`}></span>
                          {s.isActive ? "Aktivan" : "Neaktivan"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setConfirmStudent(s)}
                          disabled={resetting === s.id}
                          title="Resetuj lozinku na ***REMOVED***"
                          className="inline-flex items-center gap-1.5 text-xs text-gray-500 hover:text-primary-700 hover:bg-primary-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-40"
                        >
                          {resetting === s.id ? <Spinner size={13} /> : <ResetIcon />}
                          Reset lozinke
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
