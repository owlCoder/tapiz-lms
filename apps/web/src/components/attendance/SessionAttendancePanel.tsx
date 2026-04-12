import { useState, useMemo } from "react";
import type { Session } from "../../models/sessions/Session";
import type { Attendance } from "../../models/attendance/Attendance";
import type { Student } from "../../models/students/Student";
import { Tab } from "../../types/SessionAttendaceTabs";
import { Calendar } from "../icons";
import { SearchInput } from "../shared/SearchInput";
import { AbsentStudentItem } from "./session_panel/AbsentStudentItem";
import { BulkAddButton } from "./session_panel/BulkAddButton";
import { PresentStudentItem } from "./session_panel/PresentStudentItem";
import { SessionSelector } from "./session_panel/SessionSelector";
import { TabButtons } from "./session_panel/TabButtons";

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

  const selectedSession = sessions.find((s) => s.id === selectedSessionId) ?? null;

  const sessionAttendances = useMemo(
    () => (selectedSessionId ? attendances.filter((a) => a.session.id === selectedSessionId) : []),
    [attendances, selectedSessionId]
  );

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const presentStudentIds = new Set(sessionAttendances.map((a) => a.student.id));

  const presentStudents = useMemo(
    () => enrolledStudents.filter((s) => presentStudentIds.has(s.id)),
    [enrolledStudents, presentStudentIds]
  );

  const absentStudents = useMemo(
    () => enrolledStudents.filter((s) => !presentStudentIds.has(s.id)),
    [enrolledStudents, presentStudentIds]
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
    if (!selectedSessionId || filteredAbsent.length === 0) return;
    setBulkLoading(true);
    try {
      const ids = filteredAbsent.map((s) => s.id);
      if (ids.length === 1) {
        await onAdd(ids[0], Number(selectedSessionId));
      } else {
        await onAddBulk(ids, Number(selectedSessionId));
      }
    } finally {
      setBulkLoading(false);
    }
  };

  if (sessions.length === 0) return null;

  return (
    <div className="card p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Calendar size={18} className="text-primary-600" />
        <h3 className="text-base font-semibold text-gray-900">Prisustvo po terminu</h3>
      </div>

      <SessionSelector
        sessions={sessions}
        selectedSessionId={selectedSessionId}
        onSelect={(id) => {
          setSelectedSessionId(id);
          setActiveTab("prisutni");
          setSearch("");
        }}
      />

      {selectedSession && (
        <>
          <TabButtons
            activeTab={activeTab}
            presentCount={presentStudents.length}
            absentCount={absentStudents.length}
            onTabChange={(tab) => {
              setActiveTab(tab);
              setSearch("");
            }}
          />

          <SearchInput value={search} onChange={setSearch} />

          <div className="max-h-80 overflow-y-auto border border-gray-100 rounded-lg divide-y divide-gray-500/15">
            {activeTab === "prisutni" ? (
              filteredPresent.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-6">Nema prisutnih studenata.</p>
              ) : (
                filteredPresent.map((student) => {
                  const attendance = getAttendanceForStudent(student.id);
                  return (
                    <PresentStudentItem
                      key={student.id}
                      student={student}
                      attendance={attendance}
                      onDelete={handleDelete}
                      isLoading={loadingId === attendance?.id}
                    />
                  );
                })
              )
            ) : (
              <>
                <BulkAddButton
                  count={filteredAbsent.length}
                  onAddAll={handleAddAllAbsent}
                  isLoading={bulkLoading}
                />
                {filteredAbsent.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-6">Svi studenti su prisutni.</p>
                ) : (
                  <div className="divide-y divide-gray-500/15">
                    {filteredAbsent.map((student) => (
                      <AbsentStudentItem
                        key={student.id}
                        student={student}
                        onAdd={handleAdd}
                        isLoading={loadingId === student.id}
                        disabled={bulkLoading}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}