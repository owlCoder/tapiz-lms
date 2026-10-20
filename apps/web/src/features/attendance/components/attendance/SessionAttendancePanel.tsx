// Fast manual attendance entry for a single session: one unified student list, toggle to mark present/absent.
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { attendanceService } from "@tapizlabs/sdk/attendance";
import { qk } from "../../../../shared/queryKeys";
import { useApiError } from "../../../../shared/hooks/useApiError";
import { useSessionBuffer, useSessionRoster } from "../../hooks/useAttendanceQueries";
import type { Session } from "../../../../shared/models/Session";
import type { Attendance } from "../../../../shared/models/Attendance";
import type { Student } from "../../../../shared/models/Student";
import { useTranslation } from "react-i18next";
import { SearchInput } from "../../../../shared/components/shared/SearchInput";
import { SessionSelector } from "./session-panel/SessionSelector";
import { StudentGridCard } from "./session-panel/StudentGridCard";
import { BulkAddButton } from "./session-panel/BulkAddButton";
import { SessionBufferStatus } from "./session-panel/SessionBufferStatus";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { NoStudentsState } from "../../../../shared/components/shared/NoStudentsState";
import { Button, FieldLabel, Spinner } from "@tapizlabs/ui";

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
  const [selectedSessionId, setSelectedSessionId] = useState<number | "">("");
  const [search, setSearch] = useState("");
  const [loadingIds, setLoadingIds] = useState<Set<number>>(() => new Set());
  const [bulkLoading, setBulkLoading] = useState(false);
  const [page, setPage] = useState(1);

  const { resolveApiError } = useApiError();
  const selectedSession = sessions.find((s) => s.id === selectedSessionId) ?? null;
  const sessionQuery = useQuery({
    queryKey: qk.attendanceBySession(Number(selectedSessionId)),
    queryFn: () => attendanceService.getBySession(Number(selectedSessionId)).then(r => r.data),
    enabled: selectedSession !== null,
    staleTime: 0,
    refetchInterval: 10_000,
  });
  // Accepted QR scans are visible before the batch reaches MySQL. Only committed rows
  // have attendance IDs and can be passed to the existing delete endpoint.
  const rosterQuery = useSessionRoster(selectedSession?.id ?? null);
  const bufferQuery = useSessionBuffer(selectedSession?.id ?? null);

  const attendanceByStudentId = useMemo(
    () => new Map((sessionQuery.data ?? []).map((a) => [a.student.id, a])),
    [sessionQuery.data]
  );
  const presentIds = useMemo(() => new Set([
    ...attendanceByStudentId.keys(), ...(rosterQuery.data?.rows ?? []).map(row => row.student.id),
  ]), [attendanceByStudentId, rosterQuery.data]);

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

  const handleSessionChange = (id: number | "") => {
    setSelectedSessionId(id);
    setSearch("");
    setPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  if (sessions.length === 0) return null;

  const recordsLoading = sessionQuery.isPending || rosterQuery.isPending;
  const recordsError = sessionQuery.error ?? rosterQuery.error;

  return (
    <div className="rounded-lg border border-border-hi bg-ink-200 p-4 space-y-4">
      {/* Session selector + search */}
      <div className="flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="flex-2 min-w-0">
          <SessionSelector
            sessions={sessions}
            selectedSessionId={selectedSessionId}
            onSelect={handleSessionChange}
          />
        </div>
        <div className="flex-1 min-w-0">
          <FieldLabel htmlFor="panel-search">{t("filters.searchPlaceholder", { defaultValue: "Pretraga" })}</FieldLabel>
          <SearchInput id="panel-search" value={search} onChange={handleSearchChange} />
        </div>
      </div>

      {selectedSession && recordsLoading && <div role="status" className="flex items-center gap-2 text-sm text-txt-3"><Spinner />{t("scanStudents.page.rosterLoading")}</div>}
      {selectedSession && !recordsLoading && recordsError && <div role="alert" className="space-y-2 text-sm text-warn">
        <p>{resolveApiError(recordsError, t("scanStudents.page.rosterError"))}</p>
        <Button variant="secondary" onClick={() => { void sessionQuery.refetch(); void rosterQuery.refetch(); }}>{t("panel.retry")}</Button>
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
            <div className="flex items-center gap-2">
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
