import { useEffect, useState } from "react";
import Layout from "../../components/Layout";
import { SubjectSelector } from "../../components/ui/SubjectSelector";
import { PageHeader } from "../../components/shared/PageHeader";
import { SearchInput } from "../../components/shared/SearchInput";
import { EmptyState } from "../../components/shared/EmptyState";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { Toast } from "../../components/ui/Toast";
import { Button } from "../../components/ui/Button";
import { AddAttendanceModal } from "../../components/attendance/AddAttendanceModal";
import { attendanceService } from "../../services/attendanceService";
import { subjectService } from "../../services/subjectService";
import { sessionService } from "../../services/sessionService";
import { usePdfExport } from "../../hooks/usePdfExport";
import { useToast } from "../../hooks/useToast";
import * as Icon from "../../components/icons";
import type { Session } from "../../models/sessions/Session";
import { SkeletonTable } from "../../components/ui/Skeleton";
import { Attendance } from "../../models/attendance/Attendance";
import { Student } from "../../models/students/Student";
import { StudentSubject } from "../../models/students/StudentSubject";
import { Subject } from "../../models/subjects/Subject";

export default function AttendancesPage() {
  const [subjectId, setSubjectId]               = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject]   = useState<Subject | null>(null);
  const [attendances, setAttendances]           = useState<Attendance[]>([]);
  const [enrolledStudents, setEnrolledStudents] = useState<Student[]>([]);
  const [sessions, setSessions]                 = useState<Session[]>([]);
  const [search, setSearch]                     = useState("");
  const [loading, setLoading]                   = useState(false);
  const [loadingModal, setLoadingModal]         = useState(false);
  const [showAddModal, setShowAddModal]         = useState(false);
  const [confirmDelete, setConfirmDelete]       = useState<Attendance | null>(null);
  const [deleting, setDeleting]                 = useState(false);
  const [exporting, setExporting]               = useState(false);
  const { toast, showToast }                    = useToast();
  const { exportAttendances }                   = usePdfExport();

  // New filter states
  const [filterDate, setFilterDate] = useState<string>("");
  const [filterSessionNumber, setFilterSessionNumber] = useState<number | null>(null);

  // Funkcija koja se poziva pri promeni ID-ja predmeta – odmah postavlja loading i čisti podatke i filtere
  const handleSubjectIdChange = (newSubjectId: number | null) => {
    setSubjectId(newSubjectId);
    setSearch("");               // reset search
    setFilterDate("");           // reset date filter
    setFilterSessionNumber(null); // reset session filter
    if (newSubjectId === null) {
      setAttendances([]);
      setLoading(false);
    } else {
      setAttendances([]);
      setLoading(true);
    }
  };

  // Učitavanje prisustva kada se subjectId promeni
  useEffect(() => {
    if (!subjectId) return;

    setLoading(true);
    attendanceService.getAll(subjectId)
      .then((r) => setAttendances(r.data))
      .catch(() => setAttendances([]))
      .finally(() => setLoading(false));
  }, [subjectId]);

  // Učitavanje svih termina za odabrani predmet (za filter i modal)
  useEffect(() => {
    if (!subjectId) {
      setSessions([]);
      return;
    }
    sessionService.getAll(subjectId)
      .then((r) => setSessions(r.data))
      .catch(() => setSessions([]));
  }, [subjectId]);

  const openAddModal = async () => {
    if (!subjectId) return;
    setLoadingModal(true);
    try {
      const studRes = await subjectService.getStudents(subjectId);
      setEnrolledStudents(studRes.data.map((ss: StudentSubject) => ss.student));
      // Sessions are already loaded in state, but we can also refresh them if needed
      // (optional) await sessionService.getAll(subjectId).then(r => setSessions(r.data));
      setShowAddModal(true);
    } catch { showToast("Greška pri učitavanju podataka", false); }
    finally { setLoadingModal(false); }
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
    } catch { showToast("Greška pri brisanju", false); }
    finally { setDeleting(false); setConfirmDelete(null); }
  };

  const handleExportPdf = async () => {
    if (!selectedSubject) return;
    setExporting(true);
    try { await exportAttendances(filtered, selectedSubject); }
    finally { setExporting(false); }
  };

  // Primer filtriranja po datumu i terminu
  const filtered = attendances.filter((a) => {
    // Search filter (student name/index)
    const q = search.toLowerCase();
    const matchesSearch = 
      a.student.lastName.toLowerCase().includes(q) ||
      a.student.firstName.toLowerCase().includes(q) ||
      String(a.student.indexNumber).includes(q);

    if (!matchesSearch) return false;

    // Date filter (compare YYYY-MM-DD)
    if (filterDate) {
      const attendanceDate = new Date(a.recordedAt).toISOString().split("T")[0];
      if (attendanceDate !== filterDate) return false;
    }

    // Session number filter
    if (filterSessionNumber !== null && a.session.sessionNumber !== filterSessionNumber) {
      return false;
    }

    return true;
  });

  // Opcije za padajuću listu termina
  const sessionOptions = sessions
    .map(s => s.sessionNumber)
    .filter((value, index, self) => self.indexOf(value) === index) // unique
    .sort((a, b) => a - b);

  const hasActiveFilters = search !== "" || filterDate !== "" || filterSessionNumber !== null;

  const clearFilters = () => {
    setSearch("");
    setFilterDate("");
    setFilterSessionNumber(null);
  };

  return (
    <Layout>
      {showAddModal && <AddAttendanceModal students={enrolledStudents} sessions={sessions} subjectId={subjectId!} onAdd={handleManualAdd} onClose={() => setShowAddModal(false)} />}
      {confirmDelete && (
        <ConfirmDialog
          title="Obriši prisustvo"
          description={<>Prisustvo studenta <span className="font-medium text-gray-800">{confirmDelete.student.firstName} {confirmDelete.student.lastName}</span> za <span className="font-medium text-gray-800">Termin #{confirmDelete.session.sessionNumber}</span> biće trajno obrisano.</>}
          confirmLabel="Obriši" loading={deleting} onConfirm={handleDelete} onCancel={() => setConfirmDelete(null)}
          icon={<Icon.Trash size={22} className="text-red-500" />}
        />
      )}
      {toast && <Toast message={toast.message} ok={toast.ok} />}

      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader title="Prisustva" subtitle={loading ? "" : `${filtered.length} evidentiranih prisustva`}
          action={
            <div className="flex items-center gap-2 flex-wrap">
              {!loading && filtered.length > 0 && selectedSubject && (
                <Button variant="secondary" onClick={handleExportPdf} loading={exporting} icon={<Icon.Download size={14} />}>
                  {exporting ? "Generisanje..." : "Izvoz u PDF"}
                </Button>
              )}
              {!loading && subjectId && (
                <Button variant="primary" onClick={openAddModal} loading={loadingModal} icon={<Icon.Plus size={14} />}>
                  Dodaj prisustvo
                </Button>
              )}
              <SubjectSelector
                value={subjectId}
                onChange={handleSubjectIdChange}
                onSubjectChange={setSelectedSubject}
                role="assistant"
                className="sm:w-64"
              />
            </div>
          }
        />

        {subjectId && !loading && (
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput value={search} onChange={setSearch} placeholder="Pretraži studente..." className="w-full sm:w-64" />
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="input-field text-sm w-40"
              placeholder="Datum"
            />
            <select
              className="input-field text-sm w-40"
              value={filterSessionNumber ?? ""}
              onChange={(e) => setFilterSessionNumber(e.target.value ? Number(e.target.value) : null)}
              disabled={sessions.length === 0}
            >
              <option value="">Svi termini</option>
              {sessionOptions.map(num => (
                <option key={num} value={num}>Termin #{num}</option>
              ))}
            </select>
            {hasActiveFilters && (
              <Button variant="ghost" onClick={clearFilters} className="text-sm">
                <Icon.X size={14} className="mr-1" />
                Obriši filtere
              </Button>
            )}
          </div>
        )}

        {loading ? (
          <SkeletonTable rows={8} cols={5} />
        ) : !subjectId ? (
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
                          <span className="px-1 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-semibold mr-1">{a.student.smer} {a.student.indexNumber}/{a.student.enrollmentYear}</span>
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
                        <button onClick={() => setConfirmDelete(a)} title="Obriši prisustvo"
                          className="opacity-0 group-hover:opacity-100 inline-flex items-center justify-center w-7 h-7 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all">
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