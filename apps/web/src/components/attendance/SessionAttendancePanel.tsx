// Side panel for marking present/absent students in a live session.
import { useState, useMemo } from "react";
import type { Session } from "../../models/sessions/Session";
import type { Attendance } from "../../models/attendance/Attendance";
import type { Student } from "../../models/students/Student";
import { Tab } from "../../types/SessionAttendaceTabs";
import { Calendar } from "../icons";
import { SearchInput } from "../shared/SearchInput";
import { Pagination } from "../shared/Pagination";
import { AbsentStudentItem } from "./session_panel/AbsentStudentItem";
import { BulkAddButton } from "./session_panel/BulkAddButton";
import { PresentStudentItem } from "./session_panel/PresentStudentItem";
import { SessionSelector } from "./session_panel/SessionSelector";
import { TabButtons } from "./session_panel/TabButtons";

const STUDENTS_PER_PAGE = 10;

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
  const [selectedSessionId, setSelectedSessionId] = useState<number | "">("");
  const [activeTab, setActiveTab] = useState<Tab>("prisutni");
  const [search, setSearch] = useState("");
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [presentPage, setPresentPage] = useState(1);
  const [absentPage, setAbsentPage] = useState(1);

  const selectedSession = sessions.find((s) => s.id === selectedSessionId) ?? null;

  const sessionAttendances = useMemo(
    () => (selectedSessionId ? attendances.filter((a) => a.session.id === selectedSessionId) : []),
    [attendances, selectedSessionId]
  );

  const presentStudentIds = useMemo(
    () => new Set(sessionAttendances.map((a) => a.student.id)),
    [sessionAttendances]
  );

  const sortedEnrolledStudents = useMemo(
    () => [...enrolledStudents].sort((a, b) => a.indexNumber - b.indexNumber),
    [enrolledStudents]
  );

  const presentStudents = useMemo(
    () => sortedEnrolledStudents.filter((s) => presentStudentIds.has(s.id)),
    [sortedEnrolledStudents, presentStudentIds]
  );

  const absentStudents = useMemo(
    () => sortedEnrolledStudents.filter((s) => !presentStudentIds.has(s.id)),
    [sortedEnrolledStudents, presentStudentIds]
  );

  const filterBySearch = (students: Student[]) => {
    const q = search.toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.lastName.toLowerCase().includes(q) ||
        s.firstName.toLowerCase().includes(q) ||
        `${s.smer} ${s.indexNumber}/${s.enrollmentYear}`.toLowerCase().includes(q)
    );
  };

  const filteredPresent = filterBySearch(presentStudents);
  const filteredAbsent = filterBySearch(absentStudents);

  const presentTotalPages = Math.max(1, Math.ceil(filteredPresent.length / STUDENTS_PER_PAGE));
  const absentTotalPages = Math.max(1, Math.ceil(filteredAbsent.length / STUDENTS_PER_PAGE));

  const paginatedPresent = filteredPresent.slice(
    (presentPage - 1) * STUDENTS_PER_PAGE,
    presentPage * STUDENTS_PER_PAGE
  );
  const paginatedAbsent = filteredAbsent.slice(
    (absentPage - 1) * STUDENTS_PER_PAGE,
    absentPage * STUDENTS_PER_PAGE
  );

  const getAttendanceForStudent = (studentId: number) =>
    sessionAttendances.find((a) => a.student.id === studentId);

  const handleDelete = (att: Attendance) => onDeleteRequest(att);

  const handleAdd = async (studentId: number) => {
    if (!selectedSessionId) return;
    setLoadingId(studentId);
    try {
      await onAdd(studentId, Number(selectedSessionId));
    } finally {
      setLoadingId(null);
    }
  };

  const handleAddAllAbsent = async () => {
    if (!selectedSessionId || paginatedAbsent.length === 0) return;
    setBulkLoading(true);
    try {
      const ids = paginatedAbsent.map((s) => s.id);
      if (ids.length === 1) {
        await onAdd(ids[0], Number(selectedSessionId));
      } else {
        await onAddBulk(ids, Number(selectedSessionId));
      }
    } finally {
      setBulkLoading(false);
    }
  };

  const resetPagination = (tab: Tab) => {
    if (tab === "prisutni") setPresentPage(1);
    else setAbsentPage(1);
  };

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    setSearch("");
    resetPagination(tab);
  };

  const handleSessionChange = (id: number | "") => {
    setSelectedSessionId(id);
    setActiveTab("prisutni");
    setSearch("");
    setPresentPage(1);
    setAbsentPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPresentPage(1);
    setAbsentPage(1);
  };

  if (sessions.length === 0) return null;

  return (
    <div className="card p-5 space-y-4">
      {/* Header with icon, title, and subtitle */}
      <div className="flex items-center gap-3 mb-5">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
          <Calendar size={18} className="text-primary-600" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-gray-900">
            Prisustvo po terminu
          </h3>
          <p className="text-xs text-primary-600 mt-0.5">
            Pregled i dodavanje prisustva po terminu i tipu
          </p>
        </div>
      </div>

      <SessionSelector
        sessions={sessions}
        selectedSessionId={selectedSessionId}
        onSelect={handleSessionChange}
      />

      {selectedSession && (
        <>
          <TabButtons
            activeTab={activeTab}
            presentCount={presentStudents.length}
            absentCount={absentStudents.length}
            onTabChange={handleTabChange}
          />

          <SearchInput value={search} onChange={handleSearchChange} />

          <>
            {activeTab === "prisutni" ? (
              paginatedPresent.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-6">Nema prisutnih studenata.</p>
              ) : (
                <>
                  <div className="border border-gray-100 rounded-xl overflow-hidden">
                    {paginatedPresent.map((student) => {
                      const attendance = getAttendanceForStudent(student.id);
                      return (
                        <>
                          <PresentStudentItem
                            key={student.id}
                            student={student}
                            attendance={attendance}
                            onDelete={handleDelete}
                            isLoading={loadingId === attendance?.id}
                          />
                          <hr className="border-b border-primary-200/30" />
                        </>
                      );
                    })}
                  </div>
                  {presentTotalPages > 1 && (
                    <div className="py-3">
                      <Pagination
                        page={presentPage}
                        totalPages={presentTotalPages}
                        onChange={(p) => setPresentPage(p)}
                      />
                    </div>
                  )}
                </>
              )
            ) : (
              <>
                <BulkAddButton
                  count={paginatedAbsent.length}
                  onAddAll={handleAddAllAbsent}
                  isLoading={bulkLoading}
                />
                {paginatedAbsent.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-6">Svi studenti su prisutni.</p>
                ) : (
                  <>
                    <div className="border border-gray-100 rounded-xl overflow-hidden">
                      {paginatedAbsent.map((student) => (
                        <>
                          <AbsentStudentItem
                            key={student.id}
                            student={student}
                            onAdd={handleAdd}
                            isLoading={loadingId === student.id}
                            disabled={bulkLoading}
                          />
                          <hr className="border-b border-primary-200/30" />
                        </>
                      ))}
                    </div>
                    {absentTotalPages > 1 && (
                      <div className="py-3">
                        <Pagination
                          page={absentPage}
                          totalPages={absentTotalPages}
                          onChange={(p) => setAbsentPage(p)}
                        />
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </>
        </>
      )}
    </div>
  );
}
