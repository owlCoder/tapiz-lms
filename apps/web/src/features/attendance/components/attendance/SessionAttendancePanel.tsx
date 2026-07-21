// Fast manual attendance entry for a single session: one unified student list, toggle to mark present/absent.
import { useState, useMemo } from "react";
import type { Session } from "../../../../shared/models/Session";
import type { Attendance } from "../../../../shared/models/Attendance";
import type { Student } from "../../../../shared/models/Student";
import { useTranslation } from "react-i18next";
import { SearchInput } from "../../../../shared/components/shared/SearchInput";
import { SessionSelector } from "./session_panel/SessionSelector";
import { StudentGridCard } from "./session_panel/StudentGridCard";
import { BulkAddButton } from "./session_panel/BulkAddButton";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { NoStudentsState } from "../../../../shared/components/shared/NoStudentsState";
import { FieldLabel } from "@tapizlabs/ui";

const STUDENTS_PER_PAGE = 20;

interface SessionAttendancePanelProps {
  sessions: Session[];
  attendances: Attendance[];
  enrolledStudents: Student[];
  onAdd: (studentId: number, sessionId: number) => Promise<void>;
  onAddBulk: (studentIds: number[], sessionId: number) => Promise<void>;
  onDeleteRequest: (attendance: Attendance) => void;
}

export function SessionAttendancePanel({
  sessions,
  attendances,
  enrolledStudents,
  onAdd,
  onAddBulk,
  onDeleteRequest,
}: SessionAttendancePanelProps) {
  const { t } = useTranslation("attendance");
  const [selectedSessionId, setSelectedSessionId] = useState<number | "">("");
  const [search, setSearch] = useState("");
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [page, setPage] = useState(1);

  const sessionAttendances = useMemo(
    () => (selectedSessionId ? attendances.filter((a) => a.session.id === selectedSessionId) : []),
    [attendances, selectedSessionId]
  );

  const attendanceByStudentId = useMemo(
    () => new Map(sessionAttendances.map((a) => [a.student.id, a])),
    [sessionAttendances]
  );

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
    () => filteredStudents.filter((s) => attendanceByStudentId.has(s.id)).length,
    [filteredStudents, attendanceByStudentId]
  );
  const absentCount = filteredStudents.length - presentCount;

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / STUDENTS_PER_PAGE));
  const paginatedStudents = filteredStudents.slice((page - 1) * STUDENTS_PER_PAGE, page * STUDENTS_PER_PAGE);
  const absentOnPage = paginatedStudents.filter((s) => !attendanceByStudentId.has(s.id));

  const handleToggle = async (student: Student, attendance: Attendance | undefined) => {
    if (!selectedSessionId) return;
    setLoadingId(student.id);
    try {
      if (attendance) onDeleteRequest(attendance);
      else await onAdd(student.id, Number(selectedSessionId));
    } finally {
      setLoadingId(null);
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

  const selectedSession = sessions.find((s) => s.id === selectedSessionId) ?? null;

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

      {selectedSession && (
        <div className="rounded-xl border border-border-hi bg-tint-lavender p-3 space-y-3">
          {/* Toolbar: counts, view toggle, bulk add */}
          <div className="flex min-h-10 flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium">
              <span className="text-good">{t("panel.presentHeader", { count: presentCount })}</span>
              <span className="text-txt-4">·</span>
              <span className="text-txt-3">{t("panel.absentHeader", { count: absentCount })}</span>
            </div>
            <div className="flex items-center gap-2">
              <BulkAddButton count={absentOnPage.length} onAddAll={handleAddAllAbsent} isLoading={bulkLoading} />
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
                  isLoading={loadingId === student.id}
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
