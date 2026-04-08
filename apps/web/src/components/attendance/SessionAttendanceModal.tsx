import { useState, useMemo } from "react";
import { createPortal } from "react-dom";
import { Button } from "../ui/Button";
import { Spinner } from "../ui/Spinner";
import * as Icon from "../icons";
import type { Session } from "../../models/sessions/Session";
import type { Attendance } from "../../models/attendance/Attendance";
import type { Student } from "../../models/students/Student";

interface Props {
  sessions: Session[];
  attendances: Attendance[];      // all attendances for this subject
  enrolledStudents: Student[];    // all enrolled students
  subjectId: number;
  onAdd: (studentId: number, sessionId: number) => Promise<void>;
  onAddBulk: (studentIds: number[], sessionId: number) => Promise<void>;
  onDelete: (attendanceId: number) => Promise<void>;
  onClose: () => void;
}

type Tab = "prisutni" | "odsutni";

export function SessionAttendanceModal({
  sessions, attendances, enrolledStudents,
  onAdd, onAddBulk, onDelete, onClose,
}: Props) {
  const [selectedSessionId, setSelectedSessionId] = useState<number | "">("");
  const [activeTab, setActiveTab] = useState<Tab>("prisutni");
  const [loadingId, setLoadingId] = useState<number | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [search, setSearch] = useState("");

  const selectedSession = sessions.find(s => s.id === selectedSessionId) ?? null;

  const sessionAttendances = useMemo(() =>
    selectedSessionId
      ? attendances.filter(a => a.session.id === selectedSessionId)
      : [],
    [attendances, selectedSessionId]
  );

  const presentStudentIds = new Set(sessionAttendances.map(a => a.student.id));

  const presentStudents = useMemo(() =>
    enrolledStudents.filter(s => presentStudentIds.has(s.id)),
    [enrolledStudents, presentStudentIds]
  );

  const absentStudents = useMemo(() =>
    enrolledStudents.filter(s => !presentStudentIds.has(s.id)),
    [enrolledStudents, presentStudentIds]
  );

  const filterBySearch = (students: Student[]) => {
    const q = search.toLowerCase();
    if (!q) return students;
    return students.filter(s =>
      s.lastName.toLowerCase().includes(q) ||
      s.firstName.toLowerCase().includes(q) ||
      `${s.smer} ${s.indexNumber}/${s.enrollmentYear}`.toLowerCase().includes(q)
    );
  };

  const filteredPresent = filterBySearch(presentStudents);
  const filteredAbsent = filterBySearch(absentStudents);

  const getAttendanceForStudent = (studentId: number) =>
    sessionAttendances.find(a => a.student.id === studentId);

  const handleDelete = async (attendanceId: number) => {
    setLoadingId(attendanceId);
    try { await onDelete(attendanceId); }
    finally { setLoadingId(null); }
  };

  const handleAdd = async (studentId: number) => {
    if (!selectedSessionId) return;
    setLoadingId(studentId);
    try { await onAdd(studentId, Number(selectedSessionId)); }
    finally { setLoadingId(null); }
  };

  const handleAddAllAbsent = async () => {
    if (!selectedSessionId || filteredAbsent.length === 0) return;
    setBulkLoading(true);
    try {
      const ids = filteredAbsent.map(s => s.id);
      if (ids.length === 1) await onAdd(ids[0], Number(selectedSessionId));
      else await onAddBulk(ids, Number(selectedSessionId));
    } finally { setBulkLoading(false); }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />

      <div
        className="relative bg-white rounded-2xl shadow-xl border border-gray-100 w-full max-w-lg flex flex-col"
        style={{ animation: "var(--animate-scale-in)", maxHeight: "90vh" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100 shrink-0">
          <h3 className="text-base font-semibold text-gray-900">Prisustvo po terminu</h3>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 transition-colors">
            <Icon.X size={14} />
          </button>
        </div>

        <div className="px-6 pt-4 pb-3 space-y-3 shrink-0">
          {/* Session selector */}
          <div>
            <label className="label">Termin</label>
            <select
              value={selectedSessionId}
              onChange={(e) => { setSelectedSessionId(e.target.value ? Number(e.target.value) : ""); setActiveTab("prisutni"); setSearch(""); }}
              className="input-field"
            >
              <option value="">— Izaberi termin —</option>
              {sessions.map(s => (
                <option key={s.id} value={s.id}>Termin #{s.sessionNumber}</option>
              ))}
            </select>
          </div>

          {selectedSession && (
            <>
              {/* Tabs */}
              <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
                {(["prisutni", "odsutni"] as Tab[]).map(tab => (
                  <button
                    key={tab}
                    onClick={() => { setActiveTab(tab); setSearch(""); }}
                    className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${activeTab === tab ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                  >
                    {tab === "prisutni" ? `Prisutni (${presentStudents.length})` : `Odsutni (${absentStudents.length})`}
                  </button>
                ))}
              </div>

              {/* Search */}
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Pretraži studente..."
                className="input-field text-sm"
              />
            </>
          )}
        </div>

        {/* List */}
        {selectedSession && (
          <div className="flex-1 overflow-y-auto px-6 pb-4 min-h-0">
            {activeTab === "prisutni" ? (
              filteredPresent.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-6">Nema prisutnih studenata.</p>
              ) : (
                <div className="divide-y divide-gray-50">
                  {filteredPresent.map(s => {
                    const att = getAttendanceForStudent(s.id);
                    return (
                      <div key={s.id} className="flex items-center justify-between py-2.5 group">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="px-1.5 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-semibold shrink-0">
                            {s.smer} {s.indexNumber}/{s.enrollmentYear}
                          </span>
                          <span className="text-sm text-gray-900 truncate">{s.lastName} {s.firstName}</span>
                        </div>
                        {att && (
                          <button
                            onClick={() => handleDelete(att.id)}
                            disabled={loadingId === att.id}
                            className="shrink-0 ml-2 opacity-0 group-hover:opacity-100 flex items-center gap-1 text-xs font-medium text-red-600 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-all disabled:opacity-50"
                          >
                            {loadingId === att.id ? <Spinner size={12} /> : <Icon.Trash size={12} />}
                            <span>Obriši</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )
            ) : (
              <>
                {filteredAbsent.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-6">Svi studenti su prisutni.</p>
                ) : (
                  <>
                    {filteredAbsent.length > 1 && (
                      <div className="mb-3">
                        <button
                          onClick={handleAddAllAbsent}
                          disabled={bulkLoading}
                          className="flex items-center gap-1.5 text-xs font-medium text-primary-700 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                        >
                          {bulkLoading ? <Spinner size={12} /> : <Icon.Plus size={12} />}
                          <span>Dodaj prisustvo svima ({filteredAbsent.length})</span>
                        </button>
                      </div>
                    )}
                    <div className="divide-y divide-gray-50">
                      {filteredAbsent.map(s => (
                        <div key={s.id} className="flex items-center justify-between py-2.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded text-xs font-semibold shrink-0">
                              {s.smer} {s.indexNumber}/{s.enrollmentYear}
                            </span>
                            <span className="text-sm text-gray-700 truncate">{s.lastName} {s.firstName}</span>
                          </div>
                          <button
                            onClick={() => handleAdd(s.id)}
                            disabled={loadingId === s.id || bulkLoading}
                            className="shrink-0 ml-2 flex items-center gap-1 text-xs font-medium text-primary-700 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                          >
                            {loadingId === s.id ? <Spinner size={12} /> : <Icon.Plus size={12} />}
                            <span>Dodaj</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 shrink-0">
          <Button variant="secondary" fullWidth onClick={onClose}>Zatvori</Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
