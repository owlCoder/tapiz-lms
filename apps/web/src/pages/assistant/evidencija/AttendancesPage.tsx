// Assistant page showing all attendance records for a subject with export.
import { useState, useDeferredValue, useMemo } from "react";
import { useTranslation } from "react-i18next";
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
import { Button } from "../../../shared/components/ui/forms/Button";
import { SessionAttendancePanel } from "../../../features/attendance/components/attendance/SessionAttendancePanel";
import { AttendanceFilters } from "../../../features/attendance/components/attendance/AttendanceFilters";
import { attendanceService } from "../../../features/attendance/services/attendanceService";
import { usePdfExport } from "../../../features/analytics/hooks/usePdfExport";
import { useToast } from "../../../shared/hooks/useToast";
import type { Attendance } from "../../../shared/models/Attendance";
import type { Subject } from "../../../shared/models/Subject";
import { AttendanceTable } from "../../../features/attendance/components/attendance/SessionAttendanceTable";
import { CheckSquare, Pdf, Trash } from "../../../shared/components/icons";
import { SessionType } from "../../../constants/SessionTypes";
import { SkeletonTable } from "../../../shared/components/ui/skeleton/TableSkeletons";
import { InfoBanner } from "../../../shared/components/shared/InfoBanner";
import { ExportAttendancePdfDialog, type AttendanceExportScope } from "../../../features/attendance/components/attendance/ExportAttendancePdfDialog";

const PAGE_SIZE = 50;

export default function AttendancesPage() {
  "use no memo";
  const { t } = useTranslation("attendance");
  const qc = useQueryClient();
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [search, setSearch] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<Attendance | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const { showToast } = useToast();
  const { exportAttendances } = usePdfExport();
  const [serverPage, setServerPage] = useState(1);

  const [filterDate, setFilterDate] = useState<string>("");
  const [filterSessionNumber, setFilterSessionNumber] = useState<number | null>(null);
  const [filterSessionType, setFilterSessionType] = useState<SessionType | null>(null);

  const { data: pageResult, isLoading } = useAttendances(subjectId, serverPage, PAGE_SIZE);
  const { data: sessions = [] } = useSessions(subjectId);
  const { data: enrolledRaw = [] } = useSubjectStudents(subjectId);
  const enrolledStudents = enrolledRaw.map((ss) => ss.student);

  const attendances = useMemo(() => pageResult?.data ?? [], [pageResult]);
  const totalItems = pageResult?.total ?? 0;
  const totalPages = pageResult?.totalPages ?? 1;

  const handleSubjectIdChange = (newSubjectId: number | null) => {
    setSubjectId(newSubjectId);
    setSearch("");
    setFilterDate("");
    setFilterSessionNumber(null);
    setFilterSessionType(null);
    setServerPage(1);
  };

  const handlePageChange = (page: number) => {
    setServerPage(page);
    setSearch("");
    setFilterDate("");
    setFilterSessionNumber(null);
    setFilterSessionType(null);
  };

  // Compute available session types from sessions
  const availableSessionTypes = useMemo(() => {
    return new Set(sessions.map(s => s.sessionType as SessionType));
  }, [sessions]);

  const invalidateAttendances = () => {
    qc.invalidateQueries({ queryKey: ["attendances", subjectId!] });
  };

  const handleManualAdd = async (studentId: number, sessionId: number) => {
    try {
      await attendanceService.manualAdd(subjectId!, studentId, sessionId);
      invalidateAttendances();
      qc.invalidateQueries({ queryKey: qk.attendanceStats(subjectId!) });
      qc.invalidateQueries({ queryKey: qk.attendanceMatrix(subjectId!) });
      showToast(t("toasts.added"), true);
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      showToast(ax.response?.data?.message ?? t("toasts.addError"), false);
    }
  };

  const handleManualAddBulk = async (studentIds: number[], sessionId: number) => {
    try {
      const res = await attendanceService.manualAddBulk(subjectId!, studentIds, sessionId);
      invalidateAttendances();
      qc.invalidateQueries({ queryKey: qk.attendanceStats(subjectId!) });
      qc.invalidateQueries({ queryKey: qk.attendanceMatrix(subjectId!) });
      showToast(res.data.message, true);
    } catch (err: unknown) {
      const ax = err as import("axios").AxiosError<{ message?: string }>;
      showToast(ax.response?.data?.message ?? t("toasts.bulkAddError"), false);
    }
  };

  const handleDeleteById = async (attendanceId: number) => {
    try {
      await attendanceService.manualDelete(attendanceId, subjectId!);
      invalidateAttendances();
      qc.invalidateQueries({ queryKey: qk.attendanceStats(subjectId!) });
      qc.invalidateQueries({ queryKey: qk.attendanceMatrix(subjectId!) });
      showToast(t("toasts.deleted"), true);
    } catch { showToast(t("toasts.deleteError"), false); }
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

  const handleExportConfirm = async (scope: AttendanceExportScope, sessionId: number | null) => {
    if (!selectedSubject) return;
    setExporting(true);
    try {
      let records = filtered;
      if (scope === "all") {
        const r = await attendanceService.getAllFlat(subjectId!);
        records = r.data;
      } else if (scope === "session" && sessionId !== null) {
        const r = await attendanceService.getAllFlat(subjectId!);
        records = r.data.filter((a) => a.session.id === sessionId);
      }
      await exportAttendances(records, selectedSubject);
      setShowExportDialog(false);
    } catch { showToast(t("toasts.pdfError"), false); }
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
  };

  return (
    <Layout wide>
      {showExportDialog && selectedSubject && (
        <ExportAttendancePdfDialog
          sessions={sessions}
          visibleCount={filtered.length}
          totalCount={totalItems}
          loading={exporting}
          onConfirm={handleExportConfirm}
          onCancel={() => setShowExportDialog(false)}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          title={t("confirm.deleteTitle")}
          description={t("confirm.deleteDesc", { name: `${confirmDelete.student.firstName} ${confirmDelete.student.lastName}`, number: confirmDelete.session.sessionNumber })}
          confirmLabel={t("confirm.deleteTitle")} loading={deleting} onConfirm={handleDelete} onCancel={() => setConfirmDelete(null)}
          danger
          icon={<Trash size={22} className="text-red-500" />}
        />
      )}

      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader icon={<CheckSquare size={18} className="text-primary-600 mt-1" />} title={t("page.title")} subtitle={isLoading ? "" : t("page.subtitle", { count: totalItems })}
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

        <InfoBanner text={t("page.info")} />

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
                onSearchChange={(v) => { setSearch(v); }}
                filterDate={filterDate}
                onDateChange={(v) => { setFilterDate(v); }}
                filterSessionNumber={filterSessionNumber}
                onSessionNumberChange={(v) => { setFilterSessionNumber(v); }}
                sessionOptions={sessionOptions}
                filterSessionType={filterSessionType}
                onSessionTypeChange={(v) => { setFilterSessionType(v); }}
                availableSessionTypes={availableSessionTypes}
                hasActiveFilters={hasActiveFilters}
                onClearFilters={clearFilters}
              />
            </div>

            {/* Export button – aligned to the right on desktop */}
            {!isLoading && totalItems > 0 && selectedSubject && (
              <div className="md:mt-0 mt-2">
                <Button
                  variant="secondary"
                  onClick={() => setShowExportDialog(true)}
                  loading={exporting}
                  icon={<Pdf size={16} />}
                  className="w-full md:w-auto"
                >
                  {t("exportPdf")}
                </Button>
              </div>
            )}
          </div>
        )}

        {isLoading ? (
          <SkeletonTable rows={8} cols={5} />
        ) : !subjectId ? (
          <EmptyState message={t("page.selectSubject")} />
        ) : filtered.length === 0 ? (
          <EmptyState message={t("page.empty")} />
        ) : (
          <div key={serverPage} className="animate-fade-in-up">
            <AttendanceTable
              attendances={filtered}
              onDeleteClick={setConfirmDelete}
              deleting={deleting}
              page={serverPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
              totalItems={totalItems}
              pageSize={PAGE_SIZE}
            />
          </div>
        )}
      </div>
    </Layout>
  );
}
