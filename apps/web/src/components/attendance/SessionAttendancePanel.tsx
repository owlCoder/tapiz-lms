import { useState, useMemo } from "react";
import { Calendar, CheckCircle, X, Search, Plus, Trash } from "../../components/icons";
import { Spinner } from "../../components/ui/Spinner";
import type { Session } from "../../models/sessions/Session";
import type { Attendance } from "../../models/attendance/Attendance";
import type { Student } from "../../models/students/Student";
import { Tab } from "../../types/SessionAttendaceTabs";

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

  const selectedSession = sessions.find(s => s.id === selectedSessionId) ?? null;

  const sessionAttendances = useMemo(() =>
    selectedSessionId
      ? attendances.filter(a => a.session.id === selectedSessionId)
      : [],
    [attendances, selectedSessionId]
  );

  // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const handleDelete = (att: Attendance) => onDeleteRequest(att);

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

  if (sessions.length === 0) return null;

  return (
    <div className="card p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Calendar size={18} className="text-primary-600" />
        <h3 className="text-base font-semibold text-gray-900">Prisustvo po terminu</h3>
      </div>

      <div>
        <label className="label">Termin</label>
        <select
          value={selectedSessionId}
          onChange={(e) => {
            setSelectedSessionId(e.target.value ? Number(e.target.value) : "");
            setActiveTab("prisutni");
            setSearch("");
          }}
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
          <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
            <button
              onClick={() => { setActiveTab("prisutni"); setSearch(""); }}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === "prisutni"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <CheckCircle size={14} className={activeTab === "prisutni" ? "text-green-600" : "text-gray-400"} />
              <span>Prisutni ({presentStudents.length})</span>
            </button>
            <button
              onClick={() => { setActiveTab("odsutni"); setSearch(""); }}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === "odsutni"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <X size={14} className={activeTab === "odsutni" ? "text-red-500" : "text-gray-400"} />
              <span>Odsutni ({absentStudents.length})</span>
            </button>
          </div>
          
          <div className="relative w-full sm:w-64">
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
              <Search size={14} className="text-gray-400" />
            </div>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Pretraži studente..."
              className="input-field text-sm pl-9"
            />
          </div>
         
          <div className="max-h-80 overflow-y-auto border border-gray-100 rounded-lg divide-y divide-gray-500/15">
            {activeTab === "prisutni" ? (
              filteredPresent.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-6">Nema prisutnih studenata.</p>
              ) : (
                filteredPresent.map(s => {
                  const att = getAttendanceForStudent(s.id);
                  return (
                    <div key={s.id} className="flex items-center justify-between py-2.5 px-3 group">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-1.5 py-0.5 bg-primary-50 text-primary-700 rounded text-xs font-semibold shrink-0">
                          {s.smer} {s.indexNumber}/{s.enrollmentYear}
                        </span>
                        <span className="text-sm text-gray-900 truncate">{s.lastName} {s.firstName}</span>
                      </div>
                      {att && (
                        <button
                          onClick={() => handleDelete(att)}
                          disabled={loadingId === att.id}
                          className="shrink-0 ml-2 flex items-center gap-1 text-xs font-medium text-red-600 hover:bg-red-50 px-2.5 py-1.5 rounded-lg transition-all disabled:opacity-50"
                        >
                          {loadingId === att.id ? <Spinner size={12} /> : <Trash size={12} />}
                          <span>Obriši</span>
                        </button>
                      )}
                    </div>
                  );
                })
              )
            ) : (
              <>
                {filteredAbsent.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-6">Svi studenti su prisutni.</p>
                ) : (
                  <>
                    {filteredAbsent.length > 1 && (
                      <div className="p-2">
                        <button
                          onClick={handleAddAllAbsent}
                          disabled={bulkLoading}
                          className="flex items-center gap-1.5 text-xs font-medium bg-primary-700 text-white hover:bg-primary-800 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                        >
                          {bulkLoading ? <Spinner size={12} /> : <Plus size={12} />}
                          <span>Dodaj prisustvo svima ({filteredAbsent.length})</span>
                        </button>
                      </div>
                    )}
                    <div className="divide-y divide-gray-500/15">
                      {filteredAbsent.map(s => (
                        <div key={s.id} className="flex items-center justify-between py-2.5 px-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="px-1.5 py-0.5 bg-red-50 text-red-700 rounded text-xs font-semibold shrink-0">
                              {s.smer} {s.indexNumber}/{s.enrollmentYear}
                            </span>
                            <span className="text-sm text-gray-700 truncate">{s.lastName} {s.firstName}</span>
                          </div>
                          <button
                            onClick={() => handleAdd(s.id)}
                            disabled={loadingId === s.id || bulkLoading}
                            className="shrink-0 ml-2 flex items-center gap-1 text-xs font-medium text-primary-700 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                          >
                            {loadingId === s.id ? <Spinner size={12} /> : <Plus size={12} />}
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
        </>
      )}
    </div>
  );
}