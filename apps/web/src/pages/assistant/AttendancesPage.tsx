import { useEffect, useState, useMemo } from "react";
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
import { Spinner } from "../../components/ui/Spinner";

// ========== Inline Session Attendance Panel ==========
interface SessionAttendancePanelProps {
  sessions: Session[];
  attendances: Attendance[];
  enrolledStudents: Student[];
  onAdd: (studentId: number, sessionId: number) => Promise<void>;
  onAddBulk: (studentIds: number[], sessionId: number) => Promise<void>;
  onDelete: (attendanceId: number) => Promise<void>;
}

type Tab = "prisutni" | "odsutni";

function SessionAttendancePanel({
  sessions,
  attendances,
  enrolledStudents,
  onAdd,
  onAddBulk,
  onDelete,
}: SessionAttendancePanelProps) {
  const [selectedSessionId, setSelectedSessionId] = useState<number | "">("");
  const [activeTab, setActiveTab] = useState<Tab>("prisutni");
  const [search, setSearch] = useState("");
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);

  const selectedSession = sessions.find(s => s.id === selectedSessionId) ?? null;

  const sessionAttendances = useMemo(() =>
    selectedSessionId
      ? attendances.filter(a => a.session.id === selectedSessionId)
      : [],
    [attendances, selectedSessionId]
  );

  const presentStudentIds = new Set(sessionAttendances.map(a => a.student.id));

  const presentStudents = useMemo(() =>
    enrolledStudents.filter(s => presentStudentIds.has(s.id)),
    [enrolledStudents, presentStudentIds]
  );

  const absentStudents = useMemo(() =>
    enrolledStudents.filter(s => !presentStudentIds.has(s.id)),
    [enrolledStudents, presentStudentIds]
  );

  const filterBySearch = (students: Student[]) => {
    const q = search.toLowerCase();
    if (!q) return students;
    return students.filter(s =>
      s.lastName.toLowerCase().includes(q) ||
      s.firstName.toLowerCase().includes(q) ||
      `${s.smer} ${s.indexNumber}/${s.enrollmentYear}`.toLowerCase().includes(q)
    );
  };

  const filteredPresent = filterBySearch(presentStudents);
  const filteredAbsent = filterBySearch(absentStudents);

  const getAttendanceForStudent = (studentId: number) =>
    sessionAttendances.find(a => a.student.id === studentId);

  const handleDelete = async (attendanceId: number) => {
    setLoadingId(attendanceId);
    try { await onDelete(attendanceId); }
    finally { setLoadingId(null); }
  };

  const handleAdd = async (studentId: number) => {
    if (!selectedSessionId) return;
    setLoadingId(studentId);
    try { await onAdd(studentId, Number(selectedSessionId)); }
    finally { setLoadingId(null); }
  };

  const handleAddAllAbsent = async () => {
    if (!selectedSessionId || filteredAbsent.length === 0) return;
    setBulkLoading(true);
    try {
      const ids = filteredAbsent.map(s => s.id);
      if (ids.length === 1) await onAdd(ids[0], Number(selectedSessionId));
      else await onAddBulk(ids, Number(selectedSessionId));
    } finally { setBulkLoading(false); }
  };

  if (sessions.length === 0) return null;

  return (
    <div className="card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold text-gray-900">Prisustvo po terminu</h3>
      </div>

      {/* Session selector */}
      <div>
        <label className="label">Termin</label>
        <select
          value={selectedSessionId}
          onChange={(e) => {
            setSelectedSessionId(e.target.value ? Number(e.target.value) : "");
            setActiveTab("prisutni");
            setSearch("");
          }}
          className="input-field"
        >
          <option value="">— Izaberi termin —</option>
          {sessions.map(s => (
            <option key={s.id} value={s.id}>Termin #{s.sessionNumber}</option>
          ))}
        </select>
      </div>

      {selectedSession && (
        <>
          {/* Tabs */}
          <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
            {(["prisutni", "odsutni"] as Tab[]).map(tab => (
              <button
                key={tab}
                onClick={() => { setActiveTab(tab); setSearch(""); }}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${
                  activeTab === tab
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                {tab === "prisutni" ? `Prisutni (${presentStudents.length})` : `Odsutni (${absentStudents.length})`}
              </button>
            ))}
          </div>

          {/* Search */}
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Pretraži studente..."
            className="input-field text-sm"
          />

          {/* Student list */}
          <div className="max-h-80 overflow-y-auto border border-gray-100 rounded-lg divide-y divide-gray-50">
            {activeTab === "prisutni" ? (
              filteredPresent.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-6">Nema prisutnih studenata.</p>
              ) : (
                filteredPresent.map(s => {
                  const att = getAttendanceForStudent(s.id);
                  return (
                    <div key={s.id} className="flex items-center justify-between py-2.5 px-3 group">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-1.5 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-semibold shrink-0">
                          {s.smer} {s.indexNumber}/{s.enrollmentYear}
                        </span>
                        <span className="text-sm text-gray-900 truncate">{s.lastName} {s.firstName}</span>
                      </div>
                      {att && (
                        <button
                          onClick={() => handleDelete(att.id)}
                          disabled={loadingId === att.id}
                          className="shrink-0 ml-2 flex items-center gap-1 text-xs font-medium text-red-600 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-all disabled:opacity-50"
                        >
                          {loadingId === att.id ? <Spinner size={12} /> : <Icon.Trash size={12} />}
                          <span>Obriši</span>
                        </button>
                      )}
                    </div>
                  );
                })
              )
            ) : (
              <>
                {filteredAbsent.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-6">Svi studenti su prisutni.</p>
                ) : (
                  <>
                    {filteredAbsent.length > 1 && (
                      <div className="p-2 border-b border-gray-50">
                        <button
                          onClick={handleAddAllAbsent}
                          disabled={bulkLoading}
                          className="flex items-center gap-1.5 text-xs font-medium text-primary-700 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                        >
                          {bulkLoading ? <Spinner size={12} /> : <Icon.Plus size={12} />}
                          <span>Dodaj prisustvo svima ({filteredAbsent.length})</span>
                        </button>
                      </div>
                    )}
                    <div className="divide-y divide-gray-50">
                      {filteredAbsent.map(s => (
                        <div key={s.id} className="flex items-center justify-between py-2.5 px-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded text-xs font-semibold shrink-0">
                              {s.smer} {s.indexNumber}/{s.enrollmentYear}
                            </span>
                            <span className="text-sm text-gray-700 truncate">{s.lastName} {s.firstName}</span>
                          </div>
                          <button
                            onClick={() => handleAdd(s.id)}
                            disabled={loadingId === s.id || bulkLoading}
                            className="shrink-0 ml-2 flex items-center gap-1 text-xs font-medium text-primary-700 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                          >
                            {loadingId === s.id ? <Spinner size={12} /> : <Icon.Plus size={12} />}
                            <span>Dodaj</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ========== Main Page ==========
export default function AttendancesPage() {
  const [subjectId, setSubjectId]               = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject]   = useState<Subject | null>(null);
  const [attendances, setAttendances]           = useState<Attendance[]>([]);
  const [enrolledStudents, setEnrolledStudents] = useState<Student[]>([]);
  const [sessions, setSessions]                 = useState<Session[]>([]);
  const [search, setSearch]                     = useState("");
  const [loading, setLoading]                   = useState(false);
  const [showAddModal, setShowAddModal]         = useState(false);
  const [confirmDelete, setConfirmDelete]       = useState<Attendance | null>(null);
  const [deleting, setDeleting]                 = useState(false);
  const [exporting, setExporting]               = useState(false);
  const { toast, showToast }                    = useToast();
  const { exportAttendances }                   = usePdfExport();

  const [filterDate, setFilterDate] = useState<string>("");
  const [filterSessionNumber, setFilterSessionNumber] = useState<number | null>(null);

  const handleSubjectIdChange = (newSubjectId: number | null) => {
    setSubjectId(newSubjectId);
    setSearch("");
    setFilterDate("");
    setFilterSessionNumber(null);
    if (newSubjectId === null) {
      setAttendances([]);
      setEnrolledStudents([]);
      setSessions([]);
      setLoading(false);
    } else {
      setAttendances([]);
      setEnrolledStudents([]);
      setSessions([]);
      setLoading(true);
    }
  };

  // Load attendances when subject changes
  useEffect(() => {
    if (!subjectId) return;
    setLoading(true);
    attendanceService.getAll(subjectId)
      .then((r) => setAttendances(r.data))
      .catch(() => setAttendances([]))
      .finally(() => setLoading(false));
  }, [subjectId]);

  // Load sessions when subject changes
  useEffect(() => {
    if (!subjectId) { setSessions([]); return; }
    sessionService.getAll(subjectId)
      .then((r) => setSessions(r.data))
      .catch(() => setSessions([]));
  }, [subjectId]);

  // Load enrolled students when subject changes (for the inline panel and add modal)
  useEffect(() => {
    if (!subjectId) { setEnrolledStudents([]); return; }
    subjectService.getStudents(subjectId)
      .then((res) => setEnrolledStudents(res.data.map((ss: StudentSubject) => ss.student)))
      .catch(() => setEnrolledStudents([]));
  }, [subjectId]);

  const openAddModal = () => {
    if (!subjectId) return;
    setShowAddModal(true);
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

  const handleManualAddBulk = async (studentIds: number[], sessionId: number) => {
    try {
      const res = await attendanceService.manualAddBulk(subjectId!, studentIds, sessionId);
      setAttendances((prev) => [...res.data.added, ...prev]);
      showToast(res.data.message, true);
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      showToast(ax.response?.data?.message ?? "Greška pri grupnom dodavanju", false);
    }
  };

  const handleDeleteById = async (attendanceId: number) => {
    try {
      await attendanceService.manualDelete(attendanceId, subjectId!);
      setAttendances((prev) => prev.filter((a) => a.id !== attendanceId));
      showToast("Prisustvo obrisano", true);
    } catch { showToast("Greška pri brisanju", false); }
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

  const filtered = attendances.filter((a) => {
    const q = search.toLowerCase();
    const matchesSearch =
      a.student.lastName.toLowerCase().includes(q) ||
      a.student.firstName.toLowerCase().includes(q) ||
      String(a.student.indexNumber).includes(q);
    if (!matchesSearch) return false;
    if (filterDate) {
      const attendanceDate = new Date(a.recordedAt).toISOString().split("T")[0];
      if (attendanceDate !== filterDate) return false;
    }
    if (filterSessionNumber !== null && a.session.sessionNumber !== filterSessionNumber) return false;
    return true;
  });

  const sessionOptions = sessions
    .map(s => s.sessionNumber)
    .filter((value, index, self) => self.indexOf(value) === index)
    .sort((a, b) => a - b);

  const hasActiveFilters = search !== "" || filterDate !== "" || filterSessionNumber !== null;

  const clearFilters = () => {
    setSearch("");
    setFilterDate("");
    setFilterSessionNumber(null);
  };

  return (
    <Layout>
      {showAddModal && (
        <AddAttendanceModal
          students={enrolledStudents}
          sessions={sessions}
          subjectId={subjectId!}
          onAdd={handleManualAdd}
          onAddBulk={handleManualAddBulk}
          onClose={() => setShowAddModal(false)}
        />
      )}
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
                <Button variant="primary" onClick={openAddModal} icon={<Icon.Plus size={14} />}>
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

        {/* Inline Session Attendance Panel */}
        {subjectId && !loading && (
          <SessionAttendancePanel
            sessions={sessions}
            attendances={attendances}
            enrolledStudents={enrolledStudents}
            onAdd={handleManualAdd}
            onAddBulk={handleManualAddBulk}
            onDelete={handleDeleteById}
          />
        )}

        {/* Filters and Table */}
        {subjectId && !loading && (
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput value={search} onChange={setSearch} placeholder="Pretraži studente..." className="w-full sm:w-64" />
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="input-field text-sm w-40"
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