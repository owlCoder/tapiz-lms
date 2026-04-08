import { useEffect, useState } from "react";
import Layout from "../../components/Layout";
import { SubjectSelector } from "../../components/ui/SubjectSelector";
import { PageHeader } from "../../components/shared/PageHeader";
import { EmptyState } from "../../components/shared/EmptyState";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { Toast } from "../../components/ui/Toast";
import { Button } from "../../components/ui/Button";
import { SkeletonTable } from "../../components/ui/Skeleton";
import { SessionAttendancePanel } from "../../components/attendance/SessionAttendancePanel";
import { AttendanceFilters } from "../../components/attendance/AttendanceFilters";
import { attendanceService } from "../../services/attendanceService";
import { subjectService } from "../../services/subjectService";
import { sessionService } from "../../services/sessionService";
import { usePdfExport } from "../../hooks/usePdfExport";
import { useToast } from "../../hooks/useToast";
import * as Icon from "../../components/icons";
import type { Session } from "../../models/sessions/Session";
import type { Attendance } from "../../models/attendance/Attendance";
import type { Student } from "../../models/students/Student";
import type { StudentSubject } from "../../models/students/StudentSubject";
import type { Subject } from "../../models/subjects/Subject";
import { AttendanceTable } from "../../components/attendance/SessionAttendanceTable";
import { CheckSquare } from "../../components/icons";

export default function AttendancesPage() {
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [attendances, setAttendances] = useState<Attendance[]>([]);
  const [enrolledStudents, setEnrolledStudents] = useState<Student[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Attendance | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const { toast, showToast } = useToast();
  const { exportAttendances } = usePdfExport();

  const [filterDate, setFilterDate] = useState<string>("");
  const [filterSessionNumber, setFilterSessionNumber] = useState<number | null>(null);

  // --- data fetching (isti kao original) ---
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

  useEffect(() => {
    if (!subjectId) return;
    setLoading(true);
    attendanceService.getAll(subjectId)
      .then((r) => setAttendances(r.data))
      .catch(() => setAttendances([]))
      .finally(() => setLoading(false));
  }, [subjectId]);

  useEffect(() => {
    if (!subjectId) { setSessions([]); return; }
    sessionService.getAll(subjectId)
      .then((r) => setSessions(r.data))
      .catch(() => setSessions([]));
  }, [subjectId]);

  useEffect(() => {
    if (!subjectId) { setEnrolledStudents([]); return; }
    subjectService.getStudents(subjectId)
      .then((res) => setEnrolledStudents(res.data.map((ss: StudentSubject) => ss.student)))
      .catch(() => setEnrolledStudents([]));
  }, [subjectId]);

  // --- CRUD (isti kao original) ---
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
      await handleDeleteById(confirmDelete.id);
    } finally {
      setDeleting(false);
      setConfirmDelete(null);
    }
  };

  const handleExportPdf = async () => {
    if (!selectedSubject) return;
    setExporting(true);
    try { await exportAttendances(filtered, selectedSubject); }
    finally { setExporting(false); }
  };

  // --- filtriranje (isti kao original) ---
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

  // --- render ---
  return (
    <Layout>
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
        <PageHeader icon={<CheckSquare size={18} className="text-primary-600 mt-1" />} title="Prisustva" subtitle={loading ? "" : `${filtered.length} evidentiranih prisustva`}
          action={
            <div className="flex items-center gap-2 flex-wrap">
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
          <SessionAttendancePanel
            sessions={sessions}
            attendances={attendances}
            enrolledStudents={enrolledStudents}
            onAdd={handleManualAdd}
            onAddBulk={handleManualAddBulk}
            onDeleteRequest={(att) => setConfirmDelete(att)}
          />
        )}

        {subjectId && !loading && ( 
          <div className="md:flex gap-x-2">
            <AttendanceFilters
              search={search}
              onSearchChange={setSearch}
              filterDate={filterDate}
              onDateChange={setFilterDate}
              filterSessionNumber={filterSessionNumber}
              onSessionNumberChange={setFilterSessionNumber}
              sessionOptions={sessionOptions}
              hasActiveFilters={hasActiveFilters}
              onClearFilters={clearFilters}
            />

            {!loading && filtered.length > 0 && selectedSubject && (
              <Button className="mt-2 md:mt-0" variant="secondary" onClick={handleExportPdf} loading={exporting} icon={<Icon.Download size={14} />}>
                {exporting ? "Generisanje..." : "Izvoz prisustva u PDF"}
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
          <AttendanceTable
            attendances={filtered}
            onDeleteClick={setConfirmDelete}
            deleting={deleting}
          />
        )}
      </div>
    </Layout>
  );
}