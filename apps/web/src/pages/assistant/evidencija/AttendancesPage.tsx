// Assistant page showing all attendance records for a subject with export.
import { useState, useDeferredValue, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAttendances } from "../../../features/attendance/hooks/useAttendanceQueries";
import { useSessions } from "../../../features/attendance/hooks/useSessionQueries";
import { useSubjectStudents } from "../../../features/subjects/hooks/useSubjectQueries";
import { qk } from "../../../shared/queryKeys";
import Layout from "../../../shared/components/layout/UILayout";
import { SubjectSelector } from "../../../shared/components/ui/forms/SubjectSelector";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { EmptyState } from "../../../shared/components/shared/EmptyState";
import { ConfirmDialog } from "../../../shared/components/ui/modals/ConfirmDialog";
import { Toast } from "../../../shared/components/ui/feedback/Toast";
import { Button } from "../../../shared/components/ui/forms/Button";
import { SessionAttendancePanel } from "../../../features/attendance/components/attendance/SessionAttendancePanel";
import { AttendanceFilters } from "../../../features/attendance/components/attendance/AttendanceFilters";
import { attendanceService } from "../../../features/attendance/services/attendanceService";
import { usePdfExport } from "../../../features/analytics/hooks/usePdfExport";
import { useToast } from "../../../shared/hooks/useToast";
import type { Attendance } from "../../../shared/models/Attendance";
import type { Subject } from "../../../shared/models/Subject";
import { AttendanceTable } from "../../../features/attendance/components/attendance/SessionAttendanceTable";
import { CheckSquare, Pdf, Trash, Info } from "../../../shared/components/icons";
import { SessionType } from "../../../constants/SessionTypes";
import { SkeletonTable } from "../../../shared/components/ui/skeleton/TableSkeletons";

const ATTENDANCE_PER_PAGE = 10;

export default function AttendancesPage() {
  "use no memo";
  const qc = useQueryClient();
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [search, setSearch] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<Attendance | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const { toast, showToast } = useToast();
  const { exportAttendances } = usePdfExport();
  const [attendancePage, setAttendancePage] = useState(1);

  const [filterDate, setFilterDate] = useState<string>("");
  const [filterSessionNumber, setFilterSessionNumber] = useState<number | null>(null);
  const [filterSessionType, setFilterSessionType] = useState<SessionType | null>(null);

  const { data: attendances = [], isLoading } = useAttendances(subjectId);
  const { data: sessions = [] } = useSessions(subjectId);
  const { data: enrolledRaw = [] } = useSubjectStudents(subjectId);
  const enrolledStudents = enrolledRaw.map((ss) => ss.student);

  const handleSubjectIdChange = (newSubjectId: number | null) => {
    setSubjectId(newSubjectId);
    setSearch("");
    setFilterDate("");
    setFilterSessionNumber(null);
    setFilterSessionType(null);
    setAttendancePage(1);
  };

  // Compute available session types from sessions
  const availableSessionTypes = useMemo(() => {
    return new Set(sessions.map(s => s.sessionType as SessionType));
  }, [sessions]);

  const handleManualAdd = async (studentId: number, sessionId: number) => {
    try {
      const res = await attendanceService.manualAdd(subjectId!, studentId, sessionId);
      qc.setQueryData<Attendance[]>(qk.attendances(subjectId!), (prev) =>
        prev ? [res.data, ...prev] : [res.data],
      );

      qc.invalidateQueries({ queryKey: qk.attendanceStats(subjectId!) });
      qc.invalidateQueries({ queryKey: qk.attendanceMatrix(subjectId!) });
      showToast("Prisustvo dodato", true);
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      showToast(ax.response?.data?.message ?? "Greška pri dodavanju", false);
    }
  };

  const handleManualAddBulk = async (studentIds: number[], sessionId: number) => {
    try {
      const res = await attendanceService.manualAddBulk(subjectId!, studentIds, sessionId);
      qc.setQueryData<Attendance[]>(qk.attendances(subjectId!), (prev) =>
        prev ? [...res.data.added, ...prev] : res.data.added,
      );
      qc.invalidateQueries({ queryKey: qk.attendanceStats(subjectId!) });
      qc.invalidateQueries({ queryKey: qk.attendanceMatrix(subjectId!) });
      showToast(res.data.message, true);
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      showToast(ax.response?.data?.message ?? "Greška pri grupnom dodavanju", false);
    }
  };

  const handleDeleteById = async (attendanceId: number) => {
    try {
      await attendanceService.manualDelete(attendanceId, subjectId!);
      qc.setQueryData<Attendance[]>(qk.attendances(subjectId!), (prev) =>
        prev?.filter((a) => a.id !== attendanceId),
      );
      qc.invalidateQueries({ queryKey: qk.attendanceStats(subjectId!) });
      qc.invalidateQueries({ queryKey: qk.attendanceMatrix(subjectId!) });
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
    catch { showToast("Greška pri generisanju PDF-a", false); }
    finally { setExporting(false); }
  };

  const deferredSearch = useDeferredValue(search);

  // eslint-disable-next-line react-hooks/preserve-manual-memoization
  const filtered = useMemo(() => {
    const q = deferredSearch.toLowerCase();
    return attendances.filter((a) => {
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
      if (filterSessionType && a.session.sessionType !== filterSessionType) return false;
      return true;
    });
  }, [attendances, deferredSearch, filterDate, filterSessionNumber, filterSessionType]);

  const sessionOptions = useMemo(() => sessions
    .map(s => s.sessionNumber)
    .filter((value, index, self) => self.indexOf(value) === index)
    .sort((a, b) => a - b),
    [sessions]);

  const hasActiveFilters = search !== "" || filterDate !== "" || filterSessionNumber !== null || filterSessionType !== null;
  const clearFilters = () => {
    setSearch("");
    setFilterDate("");
    setFilterSessionNumber(null);
    setFilterSessionType(null);
    setAttendancePage(1);
  };

  const totalAttendancePages = Math.max(1, Math.ceil(filtered.length / ATTENDANCE_PER_PAGE));
  const paginatedAttendances = filtered.slice(
    (attendancePage - 1) * ATTENDANCE_PER_PAGE,
    attendancePage * ATTENDANCE_PER_PAGE
  );

  return (
    <Layout wide>
      {confirmDelete && (
        <ConfirmDialog
          title="Brisanje prisustva"
          description={<>Prisustvo studenta <span className="font-medium text-gray-800">{confirmDelete.student.firstName} {confirmDelete.student.lastName}</span> za <span className="font-medium text-gray-800">Termin #{confirmDelete.session.sessionNumber}</span> bice trajno obrisano.</>}
          confirmLabel="Brisanje" loading={deleting} onConfirm={handleDelete} onCancel={() => setConfirmDelete(null)}
          danger
          icon={<Trash size={22} className="text-red-500" />}
        />
      )}
      {toast && <Toast message={toast.message} ok={toast.ok} />}

      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader icon={<CheckSquare size={18} className="text-primary-600 mt-1" />} title="Prisustva" subtitle={isLoading ? "" : `${filtered.length} evidentiranih prisustva`}
          action={
            <div className="flex items-center gap-2 flex-wrap">
              <SubjectSelector
                value={subjectId}
                onChange={handleSubjectIdChange}
                onSubjectChange={setSelectedSubject}
                role="assistant"
                className="sm:w-90"
              />
            </div>
          }
        />

        <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-primary-50 border border-primary-100 text-xs text-primary-700">
          <Info size={14} className="shrink-0 mt-0.5" />
          <p>
            Sva evidentirana prisustva za izabrani predmet, bez obzira na to da li su unesena putem QR koda ili ručno.
            Možete dodavati i brisati zapise, kao i izvoziti tabelu u PDF.
          </p>
        </div>

        {subjectId && isLoading && (
          <div className="card animate-pulse h-24 flex items-center justify-center">
            <div className="h-4 bg-gray-200 rounded w-48" />
          </div>
        )}

        {subjectId && !isLoading && (
          <SessionAttendancePanel
            sessions={sessions}
            attendances={attendances}
            enrolledStudents={enrolledStudents}
            onAdd={handleManualAdd}
            onAddBulk={handleManualAddBulk}
            onDeleteRequest={(att) => setConfirmDelete(att)}
          />
        )}

        {subjectId && !isLoading && (
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            {/* Filters – takes remaining space */}
            <div className="flex-1 min-w-0">
              <AttendanceFilters
                search={search}
                onSearchChange={(v) => { setSearch(v); setAttendancePage(1); }}
                filterDate={filterDate}
                onDateChange={(v) => { setFilterDate(v); setAttendancePage(1); }}
                filterSessionNumber={filterSessionNumber}
                onSessionNumberChange={(v) => { setFilterSessionNumber(v); setAttendancePage(1); }}
                sessionOptions={sessionOptions}
                filterSessionType={filterSessionType}
                onSessionTypeChange={(v) => { setFilterSessionType(v); setAttendancePage(1); }}
                availableSessionTypes={availableSessionTypes}
                hasActiveFilters={hasActiveFilters}
                onClearFilters={clearFilters}
              />
            </div>

            {/* Export button – aligned to the right on desktop */}
            {!isLoading && filtered.length > 0 && selectedSubject && (
              <div className="md:mt-0 mt-2">
                <Button
                  variant="secondary"
                  onClick={handleExportPdf}
                  loading={exporting}
                  icon={<Pdf size={16} />}
                  className="w-full md:w-auto"
                >
                  {exporting ? "Generisanje..." : "Izvoz prisustva u PDF"}
                </Button>
              </div>
            )}
          </div>
        )}

        {isLoading ? (
          <SkeletonTable rows={8} cols={5} />
        ) : !subjectId ? (
          <EmptyState message="Odaberite predmet" />
        ) : filtered.length === 0 ? (
          <EmptyState message="Nema evidentiranih prisustva." />
        ) : (
          <div key={attendancePage} className="animate-fade-in-up">
            <AttendanceTable
              attendances={paginatedAttendances}
              onDeleteClick={setConfirmDelete}
              deleting={deleting}
              page={attendancePage}
              totalPages={totalAttendancePages}
              onPageChange={setAttendancePage}
              totalItems={filtered.length}
              pageSize={ATTENDANCE_PER_PAGE}
            />
          </div>
        )}
      </div>
    </Layout>
  );
}
