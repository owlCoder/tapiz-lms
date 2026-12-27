// Attendance of a subject as one table: students down, terms across.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ActionMenu, CheckSquare, EmptyState, InfoBanner, Pdf, Printer, QrCode, Button, Search, UserMinus, Users, Activity } from "@tapizlabs/ui";
import { assistantRoutes } from "../../../app/routing/routeCatalog";
import { usePdfExport } from "../../../features/analytics";
import {
  attendanceService, CellDialog, ExportAttendancePdfDialog, matchesFilter, MatrixTable, PrintRosterDialog, TermDialog,
  useAttendanceBoard, useAttendancePageActions, useDeleteSession,
  type AttendanceExportScope, type MatrixFilter, type MatrixRow, type Term,
} from "../../../features/attendance";
import { useAuth } from "../../../features/auth";
import { NoSubjectsState, useMySubjects } from "../../../features/subjects";
import { useNamespace } from "../../../i18n/useNamespace";
import { FilterChip } from "../../../shared/components/ui/FilterChip";
import { ListSearchInput } from "../../../shared/components/ui/ListSearchInput";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useApiSuccess } from "../../../shared/hooks/useApiSuccess";
import { useToast } from "../../../shared/hooks/useToast";
import { useSubjectSwitcher } from "../../../shared/subject-switcher/useSubjectSwitcher";
import { matchesQuery } from "../../../utils/search";

const FILTERS: { id: MatrixFilter; icon: React.ReactNode }[] = [
  { id: "all", icon: <Users size={13} /> },
  { id: "none", icon: <UserMinus size={13} /> },
  { id: "low", icon: <Activity size={13} /> },
];

export default function AttendancesPage() {
  const { t } = useNamespace("attendance");
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { resolveApiSuccess } = useApiSuccess();
  const { exportAttendances, exportRosterSheet } = usePdfExport();
  const { data: rawSubjects = [], isLoading: subjectsLoading } = useMySubjects();
  const subjects = [...rawSubjects].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const subject = subjects.find((item) => item.id === subjectId) ?? subjects[0] ?? null;
  const currentId = subject?.id ?? null;
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<MatrixFilter>("all");
  const [cell, setCell] = useState<{ studentId: number; termKey: string } | null>(null);
  const [termKey, setTermKey] = useState<string | null>(null);
  const [dialog, setDialog] = useState<"records" | "roster" | null>(null);
  const [exporting, setExporting] = useState(false);
  useSubjectSwitcher(subjects, currentId, (next) => { setSubjectId(next); setSearch(""); setFilter("all"); });

  const board = useAttendanceBoard(currentId);
  const { handleManualAdd, handleManualAddBulk, handleDeleteById } = useAttendancePageActions({ subjectId: currentId, t, showToast, resolveApiSuccess });
  const deleteSession = useDeleteSession(currentId);

  const { terms, rows } = board;
  const query = search.trim();
  const shown = rows.filter((row) =>
    matchesFilter(row, filter, terms.length)
    && (!query || matchesQuery(query, `${row.student.firstName} ${row.student.lastName}`, `${row.student.lastName} ${row.student.firstName}`, `${row.student.smer} ${row.student.indexNumber}/${row.student.enrollmentYear}`)));
  const marks = rows.reduce((sum, row) => sum + row.attended, 0);
  const average = rows.length && terms.length ? Math.round((marks / (rows.length * terms.length)) * 100) : 0;

  // A manual entry goes to the teacher's own session of the term, otherwise to the latest one.
  const targetOf = (term: Term) => term.sessions.find((session) => session.assistant?.id === user?.sub) ?? term.sessions[term.sessions.length - 1]!;
  const cellRow = rows.find((row) => row.student.id === cell?.studentId) ?? null;
  const cellTerm = terms.find((term) => term.key === cell?.termKey) ?? null;
  const openTerm = terms.find((term) => term.key === termKey) ?? null;
  const visibleIds = new Set(shown.map((row: MatrixRow) => row.student.id));
  const visibleRecords = board.attendances.filter((record) => visibleIds.has(record.student.id));

  const guard = async (action: () => Promise<void>) => {
    setExporting(true);
    try { await action(); setDialog(null); }
    catch { showToast(t("toasts.pdfError"), false); }
    finally { setExporting(false); }
  };

  const exportRecords = (scope: AttendanceExportScope, sessionId: number | null) => guard(async () => {
    if (!subject) return;
    const all = scope === "visible" ? visibleRecords : (await attendanceService.getAllFlat(subject.id)).data;
    await exportAttendances(scope === "session" ? all.filter((record) => record.session.id === sessionId) : all, subject);
  });

  const printRoster = (sessionId: number | null) => guard(async () => {
    if (!subject) return;
    const session = board.sessions.find((entry) => entry.id === sessionId) ?? null;
    await exportRosterSheet(board.students, subject, session && { sessionNumber: session.sessionNumber, sessionType: session.sessionType });
  });

  const removeSession = async (sessionId: number) => {
    try {
      await deleteSession.mutateAsync(sessionId);
      showToast(t("sessions.toasts.deleted"), true);
    } catch {
      showToast(t("sessions.toasts.deleteError"), false);
    }
  };

  if (subjectsLoading) return <PageLoadingState />;

  const record = <Button variant="primary" icon={<QrCode size={16} />} onClick={() => navigate(assistantRoutes.attendanceQrCode)}>{t("panel.emptyAction")}</Button>;

  return (
    <div className="w-full space-y-3">
      <ScreenTitle
        title={t("matrix.title")}
        subtitle={subject && !board.isLoading ? [subject.name, t("matrix.students", { count: rows.length }), t("matrix.terms", { count: terms.length }), t("matrix.average", { percent: average })].join(" · ") : undefined}
      >
        {subject && (
          <ActionMenu
            label={t("exportPdf")}
            icon={<Pdf size={16} />}
            buttonVariant="secondary"
            items={[
              { key: "records", label: t("exportMenu.records"), icon: <Pdf size={15} />, disabled: marks === 0, onSelect: () => setDialog("records") },
              // The blank sheet is for the day scanning fails, so it only needs enrolled students.
              { key: "roster", label: t("exportMenu.rosterSheet"), icon: <Printer size={15} />, disabled: board.students.length === 0, onSelect: () => setDialog("roster") },
            ]}
          />
        )}
      </ScreenTitle>

      {!subject ? <NoSubjectsState /> : board.isLoading ? <PageLoadingState /> : board.failed ? (
        <InfoBanner variant="warn" text={t("matrix.loadError")} />
      ) : terms.length === 0 ? (
        <EmptyState size="large" icon={<CheckSquare />} title={t("panel.emptyTitle")} description={t("panel.emptyBody")} action={record} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <ListSearchInput className="w-full sm:w-72" value={search} onChange={setSearch} placeholder={t("filters.searchPlaceholder")} />
            {FILTERS.map(({ id, icon }) => (
              <FilterChip key={id} icon={icon} active={filter === id} onClick={() => setFilter(id)} label={`${t(`matrix.filter.${id}`)} (${rows.filter((row) => matchesFilter(row, id, terms.length)).length})`} />
            ))}
          </div>
          {/* The table scrolls both ways; names, headers and totals stay in place. */}
          <div data-help="table" className="max-h-[calc(100dvh-15.5rem)] min-h-64 overflow-auto rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow)">
            {shown.length === 0 ? (
              <EmptyState size="compact" surface={false} icon={<Search />} title={t("page.noFilterResultsTitle")} />
            ) : (
              <MatrixTable terms={terms} rows={shown} onTerm={(term) => setTermKey(term.key)} onCell={(row, term) => setCell({ studentId: row.student.id, termKey: term.key })} />
            )}
          </div>
        </>
      )}

      {cellRow && cellTerm && (
        <CellDialog
          row={cellRow}
          term={cellTerm}
          defaultSession={targetOf(cellTerm)}
          onAdd={handleManualAdd}
          onDelete={handleDeleteById}
          onClose={() => setCell(null)}
        />
      )}
      {openTerm && (
        <TermDialog
          term={openTerm}
          terms={terms}
          rows={rows}
          defaultSession={targetOf(openTerm)}
          onAddMany={(ids, sessionId) => ids.length === 1 ? handleManualAdd(ids[0]!, sessionId) : handleManualAddBulk(ids, sessionId)}
          onDeleteSession={removeSession}
          onPrintRoster={(sessionId) => { void printRoster(sessionId); }}
          onClose={() => setTermKey(null)}
        />
      )}
      {dialog === "records" && subject && (
        <ExportAttendancePdfDialog
          sessions={board.sessions}
          visibleCount={visibleRecords.length}
          totalCount={board.attendances.length}
          loading={exporting}
          onConfirm={(scope, sessionId) => { void exportRecords(scope, sessionId); }}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog === "roster" && subject && (
        <PrintRosterDialog
          sessions={board.sessions}
          studentCount={board.students.length}
          loading={exporting}
          onConfirm={(sessionId) => { void printRoster(sessionId); }}
          onCancel={() => setDialog(null)}
        />
      )}
    </div>
  );
}
