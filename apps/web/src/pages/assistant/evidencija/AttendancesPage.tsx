import { useState, useDeferredValue, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  useAttendances,
  useSessions,
  SessionAttendancePanel,
  AttendanceFilters,
  AttendanceTable,
  useAttendancePageActions,
  ExportAttendancePdfDialog,
  PrintRosterDialog,
  type AttendanceExportScope,
  attendanceService,
} from "../../../features/attendance";
import { useMySubjects, useSubjectStudents } from "../../../features/subjects";
import { usePlan } from "../../../features/plan";
import { AssistantSubjectTabs } from "../../../shared/components/shared/AssistantSubjectTabs";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { EmptyState } from "@tapizlabs/ui";
import { ConfirmDialog } from "@tapizlabs/ui";
import { ActionMenu } from "@tapizlabs/ui";
import { usePdfExport } from "../../../features/analytics";
import { useToast } from "../../../shared/hooks/useToast";
import { useApiSuccess } from "../../../shared/hooks/useApiSuccess";
import type { Attendance } from "../../../shared/models/Attendance";
import { Button, CheckSquare, Pdf, Printer, QrCode, Trash, Calendar, Table } from "@tapizlabs/ui";
import { useNavigate } from "react-router-dom";
import { assistantRoutes } from "../../../app/routing/routeCatalog";
import { SessionType } from "../../../constants/SessionTypes";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { SegmentedTabs } from "@tapizlabs/ui";

const PAGE_SIZE = 50;
const FREE_PLAN_SUBJECT_LIMIT = 2;

type PageTab = "panel" | "table";

export default function AttendancesPage() {
  "use no memo";
  const { t } = useTranslation("attendance");
  const { isStarter } = usePlan();

  const { data: rawSubjects = [], isLoading: subjectsLoading } = useMySubjects();
  const sorted = [...rawSubjects].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const subjects = isStarter ? sorted.slice(0, FREE_PLAN_SUBJECT_LIMIT) : sorted;

  const [subjectId, setSubjectId] = useState<number | null>(null);
  const resolvedId = subjectId ?? subjects[0]?.id ?? null;
  const resolvedSubject = subjects.find(s => s.id === resolvedId) ?? null;

  const [activeTab, setActiveTab] = useState<PageTab>("table");
  const [search, setSearch] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<Attendance | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [exportingRoster, setExportingRoster] = useState(false);
  const [showRosterDialog, setShowRosterDialog] = useState(false);
  const { showToast } = useToast();
  const { resolveApiSuccess } = useApiSuccess();
  const { exportAttendances, exportRosterSheet } = usePdfExport();
  const [serverPage, setServerPage] = useState(1);
  const [filterDate, setFilterDate] = useState<string>("");
  const [filterSessionNumber, setFilterSessionNumber] = useState<number | null>(null);
  const [filterSessionType, setFilterSessionType] = useState<SessionType | null>(null);
  const [filterAssistantId, setFilterAssistantId] = useState<number | null>(null);

  const { data: pageResult, isLoading } = useAttendances(resolvedId, serverPage, PAGE_SIZE);
  const { data: sessions = [], isFetched: sessionsFetched } = useSessions(resolvedId);
  const navigate = useNavigate();
  const { data: enrolledRaw = [] } = useSubjectStudents(resolvedId);
  const enrolledStudents = enrolledRaw.map((ss) => ss.student);

  const { handleManualAdd, handleManualAddBulk, handleDeleteById } = useAttendancePageActions({
    subjectId: resolvedId,
    t,
    showToast,
    resolveApiSuccess,
  });

  const attendances = useMemo(() => pageResult?.data ?? [], [pageResult]);
  const totalItems = pageResult?.total ?? 0;
  const totalPages = pageResult?.totalPages ?? 1;

  const handleSelectSubject = (id: number) => {
    setSubjectId(id);
    setSearch("");
    setFilterDate("");
    setFilterSessionNumber(null);
    setFilterSessionType(null);
    setFilterAssistantId(null);
    setServerPage(1);
  };

  const handlePageChange = (page: number) => {
    setServerPage(page);
    setSearch("");
    setFilterDate("");
    setFilterSessionNumber(null);
    setFilterSessionType(null);
    setFilterAssistantId(null);
  };

  const availableSessionTypes = useMemo(
    () => new Set(sessions.map((s) => s.sessionType as SessionType)),
    [sessions],
  );

  const assistantOptions = useMemo(() => {
    const map = new Map<number, { id: number; firstName: string; lastName: string }>();
    for (const s of sessions) {
      if (s.assistant) map.set(s.assistant.id, s.assistant);
    }
    return [...map.values()].sort((a, b) => a.lastName.localeCompare(b.lastName));
  }, [sessions]);

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try { await handleDeleteById(confirmDelete.id, confirmDelete.session.id); }
    finally { setDeleting(false); setConfirmDelete(null); }
  };

  const handleExportConfirm = async (scope: AttendanceExportScope, sessionId: number | null) => {
    if (!resolvedSubject) return;
    setExporting(true);
    try {
      let records = filtered;
      if (scope === "all") {
        const r = await attendanceService.getAllFlat(resolvedId!);
        records = r.data;
      } else if (scope === "session" && sessionId !== null) {
        const r = await attendanceService.getAllFlat(resolvedId!);
        records = r.data.filter((a) => a.session.id === sessionId);
      }
      await exportAttendances(records, resolvedSubject);
      setShowExportDialog(false);
    } catch {
      showToast(t("toasts.pdfError"), false);
    } finally {
      setExporting(false);
    }
  };

  const handleRosterConfirm = async (sessionId: number | null) => {
    if (!resolvedSubject) return;
    setExportingRoster(true);
    try {
      const session = sessionId === null ? null : sessions.find((s) => s.id === sessionId) ?? null;
      await exportRosterSheet(
        enrolledStudents,
        resolvedSubject,
        session && { sessionNumber: session.sessionNumber, sessionType: session.sessionType },
      );
      setShowRosterDialog(false);
    } catch {
      showToast(t("toasts.pdfError"), false);
    } finally {
      setExportingRoster(false);
    }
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
      if (filterAssistantId !== null && a.session.assistant?.id !== filterAssistantId) return false;
      return true;
    });
  }, [attendances, deferredSearch, filterDate, filterSessionNumber, filterSessionType, filterAssistantId]);

  const sessionOptions = useMemo(
    () => sessions.map(s => s.sessionNumber).filter((v, i, self) => self.indexOf(v) === i).sort((a, b) => a - b),
    [sessions],
  );

  const hasActiveFilters = search !== "" || filterDate !== "" || filterSessionNumber !== null || filterSessionType !== null || filterAssistantId !== null;
  const clearFilters = () => { setSearch(""); setFilterDate(""); setFilterSessionNumber(null); setFilterSessionType(null); setFilterAssistantId(null); };

  return (
    <>
      {showExportDialog && resolvedSubject && (
        <ExportAttendancePdfDialog
          sessions={sessions}
          visibleCount={filtered.length}
          totalCount={totalItems}
          loading={exporting}
          onConfirm={handleExportConfirm}
          onCancel={() => setShowExportDialog(false)}
        />
      )}
      {showRosterDialog && resolvedSubject && (
        <PrintRosterDialog
          sessions={sessions}
          studentCount={enrolledStudents.length}
          loading={exportingRoster}
          onConfirm={handleRosterConfirm}
          onCancel={() => setShowRosterDialog(false)}
        />
      )}
      {confirmDelete && (
        <ConfirmDialog
          title={t("confirm.deleteTitle")}
          description={t("confirm.deleteDesc", { name: `${confirmDelete.student.firstName} ${confirmDelete.student.lastName}`, number: confirmDelete.session.sessionNumber })}
          confirmLabel={t("confirm.deleteTitle")}
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(null)}
          danger
          icon={<Trash size={22} className="text-warn" />}
        />
      )}

      <div className="space-y-5 animate-fade-in-up">
        <PageHeader
          icon={<CheckSquare size={18} />}
          title={t("page.title")}
          subtitle={subjectsLoading || isLoading ? "" : t("page.subtitle", { count: totalItems })}
          aside={subjectsLoading
            ? null
            : subjects.length > 0
              ? <AssistantSubjectTabs subjects={subjects} selectedId={resolvedId} onSelect={handleSelectSubject} />
              : null}
        />

        {!subjectsLoading && subjects.length === 0 ? (
          <EmptyState glyph="attendance" icon={<Calendar size={22} />} message={t("page.selectSubject")} />
        ) : null}

        {resolvedId && (
          <SegmentedTabs
            items={[
              { id: "table", label: t("page.tabTable"), icon: <Table size={14} /> },
              { id: "panel", label: t("page.tabPanel"), icon: <Calendar size={14} /> },
            ]}
            activeId={activeTab}
            onChange={(id) => setActiveTab(id as PageTab)}
          />
        )}

        {/* Session attendance panel */}
        {activeTab === "panel" && subjects.length > 0 && resolvedId && !isLoading && sessionsFetched && sessions.length === 0 && (
          <EmptyState
            glyph="attendance"
            icon={<Calendar size={22} />}
            title={t("panel.emptyTitle")}
            description={t("panel.emptyBody")}
            action={<Button variant="primary" icon={<QrCode size={15} />} onClick={() => navigate(`/${assistantRoutes.attendanceQrCode}`)}>{t("panel.emptyAction")}</Button>}
            size="large"
          />
        )}
        {activeTab === "panel" && subjects.length > 0 && resolvedId && !isLoading && sessions.length > 0 && (
          <SessionAttendancePanel
            key={resolvedId}
            sessions={sessions}
            enrolledStudents={enrolledStudents}
            onAdd={handleManualAdd}
            onAddBulk={handleManualAddBulk}
            onDeleteRequest={(att) => setConfirmDelete(att)}
          />
        )}

        {/* Table section */}
        {activeTab === "table" && (
          subjectsLoading || isLoading ? (
            <PageLoadingState />
          ) : subjects.length === 0 ? (
            null
          ) : !resolvedId ? (
            <EmptyState glyph="attendance" icon={<Calendar size={22} />} message={t("page.selectSubject")} />
          ) : (
            <>
              {/* Filters + PDF button above table */}
              <div className="flex flex-col md:flex-row md:items-start gap-3">
                <div className="flex-1 min-w-0">
                  <AttendanceFilters
                    search={search}
                    onSearchChange={(v) => setSearch(v)}
                    filterDate={filterDate}
                    onDateChange={(v) => setFilterDate(v)}
                    filterSessionNumber={filterSessionNumber}
                    onSessionNumberChange={(v) => setFilterSessionNumber(v)}
                    sessionOptions={sessionOptions}
                    filterSessionType={filterSessionType}
                    onSessionTypeChange={(v) => setFilterSessionType(v)}
                    availableSessionTypes={availableSessionTypes}
                    filterAssistantId={filterAssistantId}
                    onAssistantChange={(v) => setFilterAssistantId(v)}
                    assistantOptions={assistantOptions}
                    hasActiveFilters={hasActiveFilters}
                    onClearFilters={clearFilters}
                  />
                </div>
                {resolvedSubject && (
                  <div className="shrink-0">
                    <ActionMenu
                      label={t("exportPdf")}
                      icon={<Pdf size={14} />}
                      buttonVariant="secondary"
                      buttonClassName="whitespace-nowrap"
                      menuStyle={{ minWidth: "15rem" }}
                      items={[
                        {
                          key: "attendances",
                          label: t("exportMenu.records"),
                          icon: <Pdf size={14} />,
                          // Nothing recorded yet means nothing to report on.
                          disabled: totalItems === 0,
                          loading: exporting,
                          onSelect: () => setShowExportDialog(true),
                        },
                        {
                          key: "roster",
                          label: t("exportMenu.rosterSheet"),
                          icon: <Printer size={14} />,
                          /*
                           * Deliberately not gated on `totalItems`: the blank sheet exists for the
                           * session where scanning failed, so it is needed precisely when no
                           * attendance has been recorded. It needs only an enrolled roster.
                           */
                          disabled: enrolledStudents.length === 0,
                          loading: exportingRoster,
                          onSelect: () => setShowRosterDialog(true),
                        },
                      ]}
                    />
                  </div>
                )}
              </div>

              {filtered.length === 0 ? (
                hasActiveFilters ? (
                  <EmptyState
                    glyph="search"
                    icon={<CheckSquare size={22} />}
                    title={t("page.noFilterResultsTitle")}
                    description={t("page.noFilterResultsBody")}
                  />
                ) : (
                  <EmptyState glyph="attendance" icon={<CheckSquare size={22} />} title={t("page.emptyTitle")} description={t("page.emptyBody")} size="large" />
                )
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
            </>
          )
        )}
      </div>
    </>
  );
}
