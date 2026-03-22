import { useEffect, useState } from "react";
import Layout from "../../components/Layout";
import { SubjectSelector } from "../../components/ui/SubjectSelector";
import { PageHeader } from "../../components/shared/PageHeader";
import { SearchInput } from "../../components/shared/SearchInput";
import { EmptyState } from "../../components/shared/EmptyState";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { Toast } from "../../components/ui/Toast";
import { Button } from "../../components/ui/Button";
import { attendanceService } from "../../services/attendanceService";
import { subjectService } from "../../services/subjectService";
import { sessionService } from "../../services/sessionService";
import { usePdfExport } from "../../hooks/usePdfExport";
import { useToast } from "../../hooks/useToast";
import * as Icon from "../../components/icons";
import type { Attendance, StudentSubject } from "../../types";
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

function AddAttendanceModal({ students, sessions, onAdd, onClose }: AddModalProps) {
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
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-gray-900">Ručno dodaj prisustvo</h3>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 transition-colors">
            <Icon.X size={14} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="label">Pretraži studenta</label>
            <input
              type="text"
              value={searchStudent}
              onChange={(e) => setSearchStudent(e.target.value)}
              placeholder="Ime, prezime ili indeks..."
              className="input-field"
            />
          </div>

          <div>
            <label className="label">Student</label>
            <select
              value={selectedStudent}
              onChange={(e) => setSelectedStudent(e.target.value ? Number(e.target.value) : "")}
              className="input-field"
            >
              <option value="">— Izaberi studenta —</option>
              {filtered.map((s) => (
                <option key={s.id} value={s.id}>{s.lastName} {s.firstName} ({s.indexNumber})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Termin</label>
            <select
              value={selectedSession}
              onChange={(e) => setSelectedSession(e.target.value ? Number(e.target.value) : "")}
              className="input-field"
            >
              <option value="">— Izaberi termin —</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>Termin #{s.sessionNumber}</option>
              ))}
            </select>
          </div>

          <div className="flex gap-2 pt-1">
            <Button variant="secondary" fullWidth onClick={onClose}>Odustani</Button>
            <Button
              variant="primary"
              fullWidth
              onClick={handleSubmit}
              loading={loading}
              disabled={!selectedStudent || !selectedSession}
              icon={<Icon.Plus size={14} />}
            >
              Dodaj prisustvo
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
export default function AttendancesPage() {
  const [subjectId, setSubjectId]         = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [attendances, setAttendances]     = useState<Attendance[]>([]);
  const [enrolledStudents, setEnrolledStudents] = useState<Student[]>([]);
  const [sessions, setSessions]           = useState<Session[]>([]);
  const [search, setSearch]               = useState("");
  const [loading, setLoading]             = useState(false);
  const [loadingModal, setLoadingModal]   = useState(false);
  const [showAddModal, setShowAddModal]   = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Attendance | null>(null);
  const [deleting, setDeleting]           = useState(false);
  const { toast, showToast }              = useToast();
  const { exportAttendances }              = usePdfExport();
  const [exporting, setExporting]         = useState(false);

  useEffect(() => {
    if (!subjectId) { setAttendances([]); return; }
    setLoading(true);
    attendanceService.getAll(subjectId)
      .then((r) => setAttendances(r.data))
      .catch(() => setAttendances([]))
      .finally(() => setLoading(false));
  }, [subjectId]);

  const openAddModal = async () => {
    if (!subjectId) return;
    setLoadingModal(true);
    try {
      const [studRes, sessRes] = await Promise.all([
        subjectService.getStudents(subjectId),
        sessionService.getAll(subjectId),
      ]);
      setEnrolledStudents(studRes.data.map((ss: StudentSubject) => ss.student));
      setSessions(sessRes.data);
      setShowAddModal(true);
    } catch {
      showToast("Greška pri učitavanju podataka", false);
    } finally {
      setLoadingModal(false);
    }
  };

  const handleManualAdd = async (studentId: number, sessionId: number) => {
    try {
      const res = await attendanceService.manualAdd(subjectId!, studentId, sessionId);
      setAttendances((prev) => [res.data, ...prev]);
      showToast("Prisustvo dodato", true);
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      showToast(ax.response?.data?.message ?? "Greška pri dodavanju", false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await attendanceService.manualDelete(confirmDelete.id, subjectId!);
      setAttendances((prev) => prev.filter((a) => a.id !== confirmDelete.id));
      showToast("Prisustvo obrisano", true);
    } catch {
      showToast("Greška pri brisanju", false);
    } finally {
      setDeleting(false);
      setConfirmDelete(null);
    }
  };

  const handleExportPdf = async () => {
    if (!selectedSubject) return;
    setExporting(true);
    try {
      await exportAttendances(attendances, selectedSubject);
    } finally {
      setExporting(false);
    }
  };

  const filtered = attendances.filter((a) => {
    const q = search.toLowerCase();
    return (
      a.student.lastName.toLowerCase().includes(q) ||
      a.student.firstName.toLowerCase().includes(q) ||
      String(a.student.indexNumber).includes(q)
    );
  });

  return (
    <Layout>
      {showAddModal && (
        <AddAttendanceModal
          students={enrolledStudents}
          sessions={sessions}
          subjectId={subjectId!}
          onAdd={handleManualAdd}
          onClose={() => setShowAddModal(false)}
        />
      )}
      {confirmDelete && (
        <ConfirmDialog
          title="Obriši prisustvo"
          description={<>Prisustvo studenta <span className="font-medium text-gray-800">{confirmDelete.student.firstName} {confirmDelete.student.lastName}</span> za <span className="font-medium text-gray-800">Termin #{confirmDelete.session.sessionNumber}</span> biće trajno obrisano.</>}
          confirmLabel="Obriši"
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(null)}
          icon={<Icon.Trash size={22} className="text-red-500" />}
        />
      )}
      {toast && <Toast message={toast.message} ok={toast.ok} />}

      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          title="Prisustva"
          subtitle={`${attendances.length} evidentiranih prisustva`}
          action={
            <div className="flex items-center gap-2 flex-wrap">
              {attendances.length > 0 && selectedSubject && (
                <Button
                  variant="secondary"
                  onClick={handleExportPdf}
                  loading={exporting}
                  icon={<Icon.Download size={14} />}
                >
                  {exporting ? "Generisanje..." : "Izvezi PDF"}
                </Button>
              )}
              {subjectId && (
                <Button
                  variant="primary"
                  onClick={openAddModal}
                  loading={loadingModal}
                  icon={<Icon.Plus size={14} />}
                >
                  Dodaj prisustvo
                </Button>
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
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setConfirmDelete(a)}
                          title="Obriši prisustvo"
                          className="opacity-0 group-hover:opacity-100 inline-flex items-center justify-center w-7 h-7 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                        >
                          <Icon.Trash size={14} />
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
