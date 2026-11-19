// Fast manual attendance entry for one term: one unified student list, toggle to mark present/absent.
// A term (type + number) can be held by several assistants or on several days; a student is present
// when any of its realizations recorded them, so nobody shows as absent for attending another group.
import { useState, useMemo } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import { attendanceService } from "@tapizlabs/sdk/attendance";
import { qk } from "../../../../shared/queryKeys";
import { useApiError } from "../../../../shared/hooks/useApiError";
import { useSessionBuffer } from "../../hooks/useAttendanceQueries";
import { sessionAttendanceInterval } from "../../hooks/sessionAttendancePolling";
import { useAuth } from "../../../auth";
import { groupSessionsByNumberAndType } from "../sessions/types";
import type { Session } from "../../../../shared/models/Session";
import type { Attendance } from "../../../../shared/models/Attendance";
import type { Student } from "../../../../shared/models/Student";
import { useTranslation } from "react-i18next";
import { SearchInput } from "../../../../shared/components/shared/SearchInput";
import { SessionSelector } from "./session-panel/SessionSelector";
import { StudentGridCard } from "./session-panel/StudentGridCard";
import { BulkAddButton } from "./session-panel/BulkAddButton";
import { SessionBufferStatus } from "./session-panel/SessionBufferStatus";
import { RealizationSelect } from "./session-panel/RealizationSelect";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { NoStudentsState } from "../../../../shared/components/shared/NoStudentsState";
import { Button, Calendar, EmptyState, FieldLabel, RefreshCw, Spinner } from "@tapizlabs/ui";

const STUDENTS_PER_PAGE = 20;

interface SessionAttendancePanelProps {
  sessions: Session[];
  enrolledStudents: Student[];
  onAdd: (studentId: number, sessionId: number) => Promise<void>;
  onAddBulk: (studentIds: number[], sessionId: number) => Promise<void>;
  onDeleteRequest: (attendance: Attendance) => void;
}

export function SessionAttendancePanel({
  sessions,
  enrolledStudents,
  onAdd,
  onAddBulk,
  onDeleteRequest,
}: SessionAttendancePanelProps) {
  const { t } = useTranslation("attendance");
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedKey, setSelectedKey] = useState("");
  const [targetChoice, setTargetChoice] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [loadingIds, setLoadingIds] = useState<Set<number>>(() => new Set());
  const [bulkLoading, setBulkLoading] = useState(false);
  const [page, setPage] = useState(1);

  const { resolveApiError } = useApiError();
  const groups = useMemo(() => groupSessionsByNumberAndType(sessions), [sessions]);
  const selectedGroup = groups.find((g) => g.key === selectedKey) ?? null;
  const realizations = useMemo(() => selectedGroup?.sessions ?? [], [selectedGroup]);
  // Manual entries go to the chosen realization; by default the signed-in assistant's own, else the latest.
  const targetSession = realizations.find((s) => s.id === targetChoice)
    ?? realizations.find((s) => s.assistant?.id === user?.sub)
    ?? realizations.reduce<Session | null>((latest, s) => (!latest || s.id > latest.id ? s : latest), null);
  const selectedSessionId = targetSession?.id ?? "";
  const pollInterval = (session: Session) => sessionAttendanceInterval(
    session,
    queryClient.getQueryData<Attendance[]>(qk.attendanceBySession(session.id)),
    queryClient.getQueryData<{ rows: { student: { id: number } }[] }>(qk.attendanceSessionRoster(session.id))?.rows,
  );

  const sessionQueries = useQueries({
    queries: realizations.map((s) => ({
      queryKey: qk.attendanceBySession(s.id),
      queryFn: () => attendanceService.getBySession(s.id).then((r) => r.data),
      staleTime: 0,
      refetchInterval: () => pollInterval(s),
    })),
    combine: (results) => ({
      data: results.map((r) => r.data),
      pending: results.some((r) => r.isPending),
      fetching: results.some((r) => r.isFetching),
      error: results.find((r) => r.error)?.error ?? null,
    }),
  });
  // Accepted QR scans are visible before the batch reaches MySQL. Only committed rows
  // have attendance IDs and can be passed to the existing delete endpoint.
  const rosterQueries = useQueries({
    queries: realizations.map((s) => ({
      queryKey: qk.attendanceSessionRoster(s.id),
      queryFn: async () => {
        const startedAt = Date.now();
        return { rows: (await attendanceService.getSessionRoster(s.id)).data, startedAt };
      },
      staleTime: 0,
      refetchInterval: () => pollInterval(s),
    })),
    combine: (results) => ({
      data: results.map((r) => r.data),
      pending: results.some((r) => r.isPending),
      fetching: results.some((r) => r.isFetching),
      error: results.find((r) => r.error)?.error ?? null,
    }),
  });
  const bufferQuery = useSessionBuffer(targetSession?.id ?? null, () => realizations.some(s => pollInterval(s) !== false));

  const attendanceByStudentId = useMemo(() => {
    // Prefer the record in the target realization, so a toggle removes what this assistant entered.
    const map = new Map<number, Attendance>();
    sessionQueries.data.forEach((rows, index) => {
      const isTarget = realizations[index]?.id === targetSession?.id;
      for (const a of rows ?? []) if (isTarget || !map.has(a.student.id)) map.set(a.student.id, a);
    });
    return map;
  }, [sessionQueries.data, realizations, targetSession?.id]);
  const presentIds = useMemo(() => new Set([
    ...attendanceByStudentId.keys(), ...rosterQueries.data.flatMap((d) => d?.rows ?? []).map((row) => row.student.id),
  ]), [attendanceByStudentId, rosterQueries.data]);

  const sortedEnrolledStudents = useMemo(
    () => [...enrolledStudents].sort((a, b) => a.indexNumber - b.indexNumber),
    [enrolledStudents]
  );

  const filteredStudents = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return sortedEnrolledStudents;
    return sortedEnrolledStudents.filter(
      (s) =>
        s.lastName.toLowerCase().includes(q) ||
        s.firstName.toLowerCase().includes(q) ||
        `${s.smer} ${s.indexNumber}/${s.enrollmentYear}`.toLowerCase().includes(q)
    );
  }, [sortedEnrolledStudents, search]);

  const presentCount = useMemo(
    () => filteredStudents.filter((s) => presentIds.has(s.id)).length,
    [filteredStudents, presentIds]
  );
  const absentCount = filteredStudents.length - presentCount;

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / STUDENTS_PER_PAGE));
  const paginatedStudents = filteredStudents.slice((page - 1) * STUDENTS_PER_PAGE, page * STUDENTS_PER_PAGE);
  const absentOnPage = paginatedStudents.filter((s) => !presentIds.has(s.id));

  const handleToggle = async (student: Student, attendance: Attendance | undefined) => {
    if (!selectedSessionId) return;
    setLoadingIds(previous => new Set(previous).add(student.id));
    try {
      if (attendance) onDeleteRequest(attendance);
      else await onAdd(student.id, Number(selectedSessionId));
    } finally {
      setLoadingIds(previous => { const next = new Set(previous); next.delete(student.id); return next; });
    }
  };

  const handleAddAllAbsent = async () => {
    if (!selectedSessionId || absentOnPage.length === 0) return;
    setBulkLoading(true);
    try {
      const ids = absentOnPage.map((s) => s.id);
      if (ids.length === 1) await onAdd(ids[0], Number(selectedSessionId));
      else await onAddBulk(ids, Number(selectedSessionId));
    } finally {
      setBulkLoading(false);
    }
  };

  const handleSessionChange = (key: string) => {
    setSelectedKey(key);
    setTargetChoice(null);
    setSearch("");
    setPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  if (sessions.length === 0) return null;

  const recordsLoading = sessionQueries.pending || rosterQueries.pending;
  const recordsError = sessionQueries.error ?? rosterQueries.error;
  const retry = () => {
    realizations.forEach((s) => {
      void queryClient.refetchQueries({ queryKey: qk.attendanceBySession(s.id) });
      void queryClient.refetchQueries({ queryKey: qk.attendanceSessionRoster(s.id) });
    });
    if (targetSession) void bufferQuery.refetch();
  };
  const selectedSession = targetSession;

  return (
    <div className="rounded-lg border border-border-hi bg-ink-200 p-4 space-y-4">
      {/* Session selector + search */}
      <div className="flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="flex-2 min-w-0">
          <SessionSelector
            groups={groups}
            selectedKey={selectedKey}
            onSelect={handleSessionChange}
          />
        </div>
        <div className="flex-1 min-w-0">
          <FieldLabel htmlFor="panel-search">{t("filters.searchPlaceholder", { defaultValue: "Pretraga" })}</FieldLabel>
          <SearchInput id="panel-search" value={search} onChange={handleSearchChange} />
        </div>
      </div>

      {realizations.length > 1 && targetSession && (
        <RealizationSelect sessions={realizations} value={targetSession.id} onChange={setTargetChoice} />
      )}

      {!selectedGroup && (
        <EmptyState glyph="attendance" icon={<Calendar size={20} />} title={t("panel.pickTitle")} description={t("panel.pickBody")} size="compact" />
      )}

      {selectedSession && recordsLoading && <div role="status" className="flex items-center gap-2 text-sm text-txt-3"><Spinner />{t("scanStudents.page.rosterLoading")}</div>}
      {selectedSession && !recordsLoading && recordsError && <div role="alert" className="space-y-2 text-sm text-warn">
        <p>{resolveApiError(recordsError, t("scanStudents.page.rosterError"))}</p>
        <Button variant="secondary" onClick={retry}>{t("panel.retry")}</Button>
      </div>}
      {selectedSession && !recordsLoading && !recordsError && (
        <div className="rounded-xl border border-border-hi bg-tint-lavender p-3 space-y-3">
          {bufferQuery.data && <SessionBufferStatus status={bufferQuery.data} />}
          {/* Toolbar: counts, view toggle, bulk add */}
          <div className="flex min-h-10 flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium">
              <span className="text-good">{t("panel.presentHeader", { count: presentCount })}</span>
              <span className="text-txt-4">·</span>
              <span className="text-txt-3">{t("panel.absentHeader", { count: absentCount })}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} loading={sessionQueries.fetching || rosterQueries.fetching} onClick={retry}>
                {t("common.refresh", { ns: "common" })}
              </Button>
              <BulkAddButton count={absentOnPage.length} onAddAll={handleAddAllAbsent} isLoading={bulkLoading || loadingIds.size > 0} />
            </div>
          </div>

          {/* Student grid */}
          {paginatedStudents.length === 0 ? (
            <NoStudentsState message={t("shared.noResults", { search })} className="py-4" />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
              {paginatedStudents.map((student) => (
                <StudentGridCard
                  key={student.id}
                  student={student}
                  attendance={attendanceByStudentId.get(student.id)}
                  present={presentIds.has(student.id)}
                  isLoading={loadingIds.has(student.id) || bulkLoading}
                  onToggle={handleToggle}
                />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="pt-1">
              <Pagination page={page} totalPages={totalPages} onChange={setPage} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
