import { useEffect, useState } from "react";
import Layout from "../../components/Layout";
import { SubjectSelector } from "../../components/ui/SubjectSelector";
import { PageHeader } from "../../components/shared/PageHeader";
import { SearchInput } from "../../components/shared/SearchInput";
import { EmptyState } from "../../components/shared/EmptyState";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { Toast } from "../../components/ui/Toast";
import { Spinner } from "../../components/ui/Spinner";
import { attendanceService } from "../../services/attendanceService";
import { subjectService } from "../../services/subjectService";
import { studentService } from "../../services/studentService";
import { sessionService } from "../../services/sessionService";
import { usePdfExport } from "../../hooks/usePdfExport";
import { useToast } from "../../hooks/useToast";
import type { Attendance } from "../../types";
import type { Subject, Student } from "../../types";
import type { Session } from "../../models/Session";
import { createPortal } from "react-dom";

// ── Manual-add modal ─────────────────────────────────────────────────────────
interface AddModalProps {
  students: Student[];
  sessions: Session[];
  subjectId: number;
  onAdd: (studentId: number, sessionId: number) => Promise<void>;
  onClose: () => void;
}

function AddAttendanceModal({ students, sessions, subjectId, onAdd, onClose }: AddModalProps) {
  const [selectedStudent, setSelectedStudent] = useState<number | "">("");
  const [selectedSession, setSelectedSession] = useState<number | "">("");
  const [loading, setLoading] = useState(false);
  const [searchStudent, setSearchStudent] = useState("");

  const filtered = students.filter((s) => {
    const q = searchStudent.toLowerCase();
    return s.lastName.toLowerCase().includes(q) || s.firstName.toLowerCase().includes(q) || String(s.indexNumber).includes(q);
  });

  const handleSubmit = async () => {
    if (!selectedStudent || !selectedSession) return;
    setLoading(true);
    try {
      await onAdd(Number(selectedStudent), Number(selectedSession));
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl border border-gray-100 p-6 w-full max-w-md" style={{ animation: "var(--animate-scale-in)" }}>
        <h3 className="text-base font-semibold text-gray-900 mb-4">Ručno dodaj prisustvo</h3>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Pretraži studenta</label>
            <input
              type="text"
              value={searchStudent}
              onChange={(e) => setSearchStudent(e.target.value)}
              placeholder="Ime, prezime ili indeks..."
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Student</label>
            <select
              value={selectedStudent}
              onChange={(e) => setSelectedStudent(e.target.value ? Number(e.target.value) : "")}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
            >
              <option value="">— Izaberi studenta —</option>
              {filtered.map((s) => (
                <option key={s.id} value={s.id}>{s.lastName} {s.firstName} ({s.indexNumber})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Termin</label>
            <select
              value={selectedSession}
              onChange={(e) => setSelectedSession(e.target.value ? Number(e.target.value) : "")}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
            >
              <option value="">— Izaberi termin —</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>Termin #{s.sessionNumber}</option>
              ))}
            </select>
          </div>
        </div>

        <p className="text-xs text-amber-600 bg-amber-50 rounded-lg px-3 py-2 mt-4">
          Ručno dodato prisustvo se evidentira u ime asistenta — koristite samo ako student nije mogao da skenira QR kod iz tehničkih razloga.
        </p>

        <div className="flex gap-2 mt-5">
          <button onClick={onClose} className="btn-secondary flex-1 py-2">Odustani</button>
          <button
            onClick={handleSubmit}
            disabled={!selectedStudent || !selectedSession || loading}
            className="btn-primary flex-1 py-2 disabled:opacity-60"
          >
            {loading ? <span className="flex items-center justify-center gap-2"><Spinner size={14} />Čuvanje...</span> : "Dodaj prisustvo"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function AttendancesPage() {
  const [subjectId, setSubjectId]         = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [attendances, setAttendances]     = useState<Attendance[]>([]);
  const [loading, setLoading]             = useState(false);
  const [search, setSearch]               = useState("");

  // For manual-add modal
  const [showAddModal, setShowAddModal]   = useState(false);
  const [enrolledStudents, setEnrolledStudents] = useState<Student[]>([]);
  const [sessions, setSessions]           = useState<Session[]>([]);
  const [loadingModal, setLoadingModal]   = useState(false);

  // For delete confirm
  const [confirmDelete, setConfirmDelete] = useState<Attendance | null>(null);
  const [deleting, setDeleting]           = useState(false);

  const [exporting, setExporting]         = useState(false);
  const { exportAttendances }             = usePdfExport();
  const { toast, showToast }              = useToast();

  const loadAttendances = (id: number) => {
    setLoading(true);
    attendanceService.getAll(id)
      .then((r) => setAttendances(r.data))
      .catch(() => setAttendances([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!subjectId) return;
    loadAttendances(subjectId);
  }, [subjectId]);

  const filtered = attendances.filter((a) => {
    const q = search.toLowerCase();
    return a.student.lastName.toLowerCase().includes(q) || a.student.firstName.toLowerCase().includes(q) ||
      String(a.student.indexNumber).includes(q) || String(a.session.sessionNumber).includes(q);
  });

  // Load enrolled students + sessions for modal
  const openAddModal = async () => {
    if (!subjectId) return;
    setLoadingModal(true);
    try {
      const [ssRes, seRes] = await Promise.all([
        subjectService.getStudents(subjectId),
        sessionService.getAll(subjectId),
      ]);
      setEnrolledStudents(ssRes.data.map((ss: any) => ss.student));
      setSessions(seRes.data);
      setShowAddModal(true);
    } catch {
      showToast("Greška pri učitavanju podataka", false);
    } finally {
      setLoadingModal(false);
    }
  };

  const handleManualAdd = async (studentId: number, sessionId: number) => {
    if (!subjectId) return;
    try {
      await attendanceService.manualAdd(subjectId, studentId, sessionId);
      showToast("Prisustvo dodato", true);
      loadAttendances(subjectId);
    } catch (e: any) {
      const msg = e?.response?.data?.message ?? "Greška pri dodavanju";
      showToast(msg, false);
      throw e;
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete || !subjectId) return;
    setDeleting(true);
    try {
      await attendanceService.manualDelete(confirmDelete.id, subjectId);
      setAttendances((prev) => prev.filter((a) => a.id !== confirmDelete.id));
      showToast("Prisustvo obrisano", true);
    } catch (e: any) {
      showToast(e?.response?.data?.message ?? "Greška pri brisanju", false);
    } finally {
      setDeleting(false);
      setConfirmDelete(null);
    }
  };

  const handleExportPdf = async () => {
    if (!selectedSubject) return;
    setExporting(true);
    await exportAttendances(attendances, selectedSubject);
    setExporting(false);
  };

  return (
    <Layout>
      {toast && <Toast message={toast.message} ok={toast.ok} />}

      {confirmDelete && (
        <ConfirmDialog
          title="Obriši prisustvo"
          description={
            <>Obrisati prisustvo studenta <span className="font-medium">{confirmDelete.student.lastName} {confirmDelete.student.firstName}</span> za termin #{confirmDelete.session.sessionNumber}?</>
          }
          confirmLabel="Obriši"
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      {showAddModal && (
        <AddAttendanceModal
          students={enrolledStudents}
          sessions={sessions}
          subjectId={subjectId!}
          onAdd={handleManualAdd}
          onClose={() => setShowAddModal(false)}
        />
      )}

      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          title="Prisustva"
          subtitle={`${attendances.length} evidentiranih prisustva`}
          action={
            <div className="flex items-center gap-2 flex-wrap">
              {/* Feature 2: PDF export */}
              {attendances.length > 0 && selectedSubject && (
                <button
                  onClick={handleExportPdf}
                  disabled={exporting}
                  className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg border border-red-200 transition-all active:scale-95 disabled:opacity-60"
                >
                  {exporting ? <><Spinner size={14} /><span>Generisanje...</span></> : (
                    <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                        <line x1="12" y1="18" x2="12" y2="12" />
                        <polyline points="9 15 12 18 15 15" />
                      </svg>
                      Izvezi u PDF
                    </>
                  )}
                </button>
              )}
              {/* Feature 3: Manual add */}
              {subjectId && (
                <button
                  onClick={openAddModal}
                  disabled={loadingModal}
                  className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-lg border border-primary-200 transition-all active:scale-95 disabled:opacity-60"
                >
                  {loadingModal ? <Spinner size={14} /> : (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                  )}
                  Dodaj prisustvo
                </button>
              )}
              <SubjectSelector value={subjectId} onChange={setSubjectId} onSubjectChange={setSelectedSubject} role="assistant" className="sm:w-64" />
            </div>
          }
        />

        {subjectId && (
          <SearchInput value={search} onChange={setSearch} placeholder="Pretraži..." className="w-full sm:w-64" />
        )}

        {loading ? <EmptyState loading /> : !subjectId ? (
          <EmptyState message="Odaberite predmet" />
        ) : filtered.length === 0 ? (
          <EmptyState message="Nema evidentiranih prisustva." />
        ) : (
          <div className="card overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Student</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Termin</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider hidden md:table-cell">Evidentirano</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Akcije</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((a) => (
                    <tr key={a.id} className="hover:bg-gray-50/70 transition-colors group">
                      <td className="px-4 py-3">
                        <span className="font-medium text-gray-900">{a.student.lastName} {a.student.firstName}</span>
                        <p className="text-xs text-gray-400 mt-0.5 font-mono">
                          <span className="px-1 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-semibold mr-1">{a.student.smer}</span>
                          {a.student.indexNumber}<span className="text-gray-400">/{a.student.enrollmentYear}</span>
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-medium">#{a.session.sessionNumber}</span>
                      </td>
                      <td className="px-4 py-3 text-gray-400 text-xs hidden md:table-cell">
                        {new Date(a.recordedAt).toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric" })}
                        {" "}{new Date(a.recordedAt).toLocaleTimeString("sr-RS", { hour: "2-digit", minute: "2-digit" })}
                      </td>
                      {/* Feature 3: delete button */}
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setConfirmDelete(a)}
                          title="Obriši prisustvo"
                          className="opacity-0 group-hover:opacity-100 inline-flex items-center justify-center w-7 h-7 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                        >
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                            <path d="M10 11v6" /><path d="M14 11v6" />
                            <path d="M9 6V4h6v2" />
                          </svg>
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
