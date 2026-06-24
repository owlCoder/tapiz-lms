// Side panel for marking present/absent students in a live session.
import { useState, useMemo } from "react";
import type { Session } from "../../../../shared/models/Session";
import type { Attendance } from "../../../../shared/models/Attendance";
import type { Student } from "../../../../shared/models/Student";
import { Tab } from "../../../../types/SessionAttendanceTabs";
import { useTranslation } from "react-i18next";
import { Calendar } from "@tapizlabs/ui";
import { SearchInput } from "../../../../shared/components/shared/SearchInput";
import { SessionSelector } from "./session_panel/SessionSelector";
import { TabButtons } from "./session_panel/TabButtons";
import { AttendanceColumn } from "./session_panel/AttendanceColumn";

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
  const { t } = useTranslation("attendance");
  const [selectedSessionId, setSelectedSessionId] = useState<number | "">("");
  const [activeTab, setActiveTab] = useState<Tab>("prisutni");
  const [search, setSearch] = useState("");
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [presentPage, setPresentPage] = useState(1);
  const [absentPage, setAbsentPage] = useState(1);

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

  const paginatedPresent = filteredPresent.slice((presentPage - 1) * STUDENTS_PER_PAGE, presentPage * STUDENTS_PER_PAGE);
  const paginatedAbsent = filteredAbsent.slice((absentPage - 1) * STUDENTS_PER_PAGE, absentPage * STUDENTS_PER_PAGE);

  const getAttendanceForStudent = (studentId: number) =>
    sessionAttendances.find((a) => a.student.id === studentId);

  const handleAdd = async (studentId: number) => {
    if (!selectedSessionId) return;
    setLoadingId(studentId);
    try { await onAdd(studentId, Number(selectedSessionId)); }
    finally { setLoadingId(null); }
  };

  const handleAddAllAbsent = async () => {
    if (!selectedSessionId || paginatedAbsent.length === 0) return;
    setBulkLoading(true);
    try {
      const ids = paginatedAbsent.map((s) => s.id);
      if (ids.length === 1) await onAdd(ids[0], Number(selectedSessionId));
      else await onAddBulk(ids, Number(selectedSessionId));
    } finally { setBulkLoading(false); }
  };

  const handleTabChange = (tab: Tab) => {
    setActiveTab(tab);
    setSearch("");
    if (tab === "prisutni") setPresentPage(1);
    else setAbsentPage(1);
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

  const selectedSession = sessions.find((s) => s.id === selectedSessionId) ?? null;

  return (
    <div className="border border-border-hi border-t-2 border-t-primary-300 bg-ink-200 p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center w-9 h-9 shrink-0 border border-[rgba(94,231,255,0.12)] bg-[rgba(94,231,255,0.06)]">
          <Calendar size={16} className="text-primary-300" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-txt-1">{t("panel.panelTitle", { defaultValue: "Prisustvo po terminu" })}</h3>
          <p className="text-xs text-primary-300 mt-0.5">{t("panel.panelSubtitle", { defaultValue: "Pregled i dodavanje prisustva po terminu i tipu" })}</p>
        </div>
      </div>

      {/* Session selector + search */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SessionSelector
          sessions={sessions}
          selectedSessionId={selectedSessionId}
          onSelect={handleSessionChange}
        />
        <div>
          <label className="block text-xs font-medium text-txt-3 mb-1">{t("filters.searchPlaceholder", { defaultValue: "Pretraga" })}</label>
          <SearchInput value={search} onChange={handleSearchChange} />
        </div>
      </div>

      {selectedSession && (
        <>
          {/* Mobile — tabbed */}
          <div className="block md:hidden">
            <TabButtons
              activeTab={activeTab}
              presentCount={presentStudents.length}
              absentCount={absentStudents.length}
              onTabChange={handleTabChange}
            />
            <div className="mt-3">
              {activeTab === "prisutni" ? (
                <AttendanceColumn
                  mode="present"
                  students={paginatedPresent}
                  totalCount={presentStudents.length}
                  page={presentPage}
                  totalPages={presentTotalPages}
                  loadingId={loadingId}
                  bulkLoading={bulkLoading}
                  getAttendance={getAttendanceForStudent}
                  onAdd={handleAdd}
                  onDelete={onDeleteRequest}
                  onAddAll={handleAddAllAbsent}
                  onPageChange={setPresentPage}
                />
              ) : (
                <AttendanceColumn
                  mode="absent"
                  students={paginatedAbsent}
                  totalCount={absentStudents.length}
                  page={absentPage}
                  totalPages={absentTotalPages}
                  loadingId={loadingId}
                  bulkLoading={bulkLoading}
                  getAttendance={getAttendanceForStudent}
                  onAdd={handleAdd}
                  onDelete={onDeleteRequest}
                  onAddAll={handleAddAllAbsent}
                  onPageChange={setAbsentPage}
                />
              )}
            </div>
          </div>

          {/* Desktop — two columns */}
          <div className="hidden md:grid md:grid-cols-2 gap-6">
            <AttendanceColumn
              mode="present"
              students={paginatedPresent}
              totalCount={presentStudents.length}
              page={presentPage}
              totalPages={presentTotalPages}
              loadingId={loadingId}
              bulkLoading={bulkLoading}
              getAttendance={getAttendanceForStudent}
              onAdd={handleAdd}
              onDelete={onDeleteRequest}
              onAddAll={handleAddAllAbsent}
              onPageChange={setPresentPage}
              gridCols="grid-cols-1 md:grid-cols-2"
            />
            <AttendanceColumn
              mode="absent"
              students={paginatedAbsent}
              totalCount={absentStudents.length}
              page={absentPage}
              totalPages={absentTotalPages}
              loadingId={loadingId}
              bulkLoading={bulkLoading}
              getAttendance={getAttendanceForStudent}
              onAdd={handleAdd}
              onDelete={onDeleteRequest}
              onAddAll={handleAddAllAbsent}
              onPageChange={setAbsentPage}
              gridCols="grid-cols-1 md:grid-cols-2"
            />
          </div>
        </>
      )}
    </div>
  );
}

