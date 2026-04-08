import { useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "../ui/Button";
import * as Icon from "../icons";
import type { Session } from "../../models/sessions/Session";
import { Student } from "../../models/students/Student";

interface Props {
  students: Student[];
  sessions: Session[];
  subjectId: number;
  onAdd: (studentId: number, sessionId: number) => Promise<void>;
  onAddBulk: (studentIds: number[], sessionId: number) => Promise<void>;
  onClose: () => void;
}

export function AddAttendanceModal({ students, sessions, onAdd, onAddBulk, onClose }: Props) {
  const [selectedStudents, setSelectedStudents] = useState<Set<number>>(new Set());
  const [selectedSession, setSelectedSession] = useState<number | "">("");
  const [loading, setLoading] = useState(false);
  const [searchStudent, setSearchStudent] = useState("");
  const [open, setOpen] = useState(false);

  const sortedStudents = [...students].sort((a, b) => {
    if (a.indexNumber !== b.indexNumber) return a.indexNumber - b.indexNumber;
    return a.enrollmentYear - b.enrollmentYear;
  });

  const filtered = sortedStudents.filter((s) => {
    const q = searchStudent.toLowerCase();
    return (
      s.lastName.toLowerCase().includes(q) ||
      s.firstName.toLowerCase().includes(q) ||
      `${s.smer} ${s.indexNumber}/${s.enrollmentYear}`.toLowerCase().includes(q)
    );
  });

  const toggleStudent = (id: number) => {
    setSelectedStudents((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const removeStudent = (id: number) => {
    setSelectedStudents((prev) => { const next = new Set(prev); next.delete(id); return next; });
  };

  const selectedList = sortedStudents.filter((s) => selectedStudents.has(s.id));

  const handleSubmit = async () => {
    if (selectedStudents.size === 0 || !selectedSession) return;
    setLoading(true);
    try {
      const ids = Array.from(selectedStudents);
      if (ids.length === 1) {
        await onAdd(ids[0], Number(selectedSession));
      } else {
        await onAddBulk(ids, Number(selectedSession));
      }
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />

      <div
        className="relative bg-white rounded-2xl shadow-xl border border-gray-100 p-6 w-full max-w-md"
        style={{ animation: "var(--animate-scale-in)" }}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-gray-900">Ručno dodaj prisustvo</h3>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 transition-colors">
            <Icon.X size={14} />
          </button>
        </div>

        <div className="space-y-4">
          {/* STUDENT MULTI-SELECT */}
          <div className="relative">
            <label className="label">
              Studenti
              {selectedStudents.size > 0 && (
                <span className="ml-2 text-xs font-normal text-primary-600 bg-primary-50 px-1.5 py-0.5 rounded-full">
                  {selectedStudents.size} odabrano
                </span>
              )}
            </label>

            {selectedList.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2 max-h-24 overflow-y-auto">
                {selectedList.map((s) => (
                  <span key={s.id} className="inline-flex items-center gap-1 bg-primary-50 text-primary-700 text-xs font-medium px-2 py-1 rounded-full">
                    {s.lastName} {s.firstName}
                    <span className="text-primary-400 font-mono">{s.indexNumber}/{s.enrollmentYear}</span>
                    <button type="button" onClick={() => removeStudent(s.id)} className="ml-0.5 text-primary-400 hover:text-primary-700 transition-colors">
                      <Icon.X size={10} />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <input
              value={searchStudent}
              onChange={(e) => { setSearchStudent(e.target.value); setOpen(true); }}
              onFocus={() => setOpen(true)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setOpen(false);
                if (e.key === "Enter" && filtered.length > 0) {
                  toggleStudent(filtered[0].id);
                  setSearchStudent("");
                }
              }}
              placeholder="Pretraži i dodaj studente..."
              className="input-field"
            />

            {open && (
              <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-52 overflow-y-auto">
                {filtered.length === 0 && (
                  <div className="px-3 py-2 text-sm text-gray-400">Nema rezultata</div>
                )}
                {filtered.slice(0, 20).map((s) => {
                  const isSelected = selectedStudents.has(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => { toggleStudent(s.id); setSearchStudent(""); setOpen(false); }}
                      className={`w-full text-left px-3 py-2 text-sm flex justify-between items-center transition-colors ${isSelected ? "bg-primary-50 text-primary-700" : "hover:bg-gray-50"}`}
                    >
                      <span className="flex items-center gap-2">
                        {isSelected && <Icon.Check size={12} className="text-primary-600 shrink-0" />}
                        {s.lastName} {s.firstName}
                      </span>
                      <span className="text-gray-400 font-mono text-xs">{s.smer} {s.indexNumber}/{s.enrollmentYear}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* SESSION SELECT */}
          <div>
            <label className="label">Termin</label>
            <select value={selectedSession} onChange={(e) => setSelectedSession(e.target.value ? Number(e.target.value) : "")} className="input-field">
              <option value="">— Izaberi termin —</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>Termin #{s.sessionNumber}</option>
              ))}
            </select>
          </div>

          {/* BUTTONS */}
          <div className="flex gap-2 pt-1">
            <Button variant="secondary" fullWidth onClick={onClose}>Odustani</Button>
            <Button
              variant="primary"
              fullWidth
              onClick={handleSubmit}
              loading={loading}
              disabled={selectedStudents.size === 0 || !selectedSession}
              icon={<Icon.Plus size={14} />}
            >
              {selectedStudents.size > 1 ? `Dodaj prisustvo (${selectedStudents.size})` : "Dodaj prisustvo"}
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
