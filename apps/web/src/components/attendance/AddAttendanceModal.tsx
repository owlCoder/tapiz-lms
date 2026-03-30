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
  onClose: () => void;
}

export function AddAttendanceModal({ students, sessions, onAdd, onClose }: Props) {
  const [selectedStudent, setSelectedStudent] = useState<number | "">("");
  const [selectedSession, setSelectedSession] = useState<number | "">("");
  const [loading, setLoading] = useState(false);

  const [searchStudent, setSearchStudent] = useState("");
  const [open, setOpen] = useState(false);

  // stabilno sortiranje po indeksu pa godini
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

  const handleSubmit = async () => {
    if (!selectedStudent || !selectedSession) return;

    setLoading(true);
    try {
      await onAdd(Number(selectedStudent), Number(selectedSession));
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div
        className="absolute inset-0 bg-black/30 backdrop-blur-sm"
        onClick={onClose}
      />

      <div
        className="relative bg-white rounded-2xl shadow-xl border border-gray-100 p-6 w-full max-w-md"
        style={{ animation: "var(--animate-scale-in)" }}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-gray-900">
            Ručno dodaj prisustvo
          </h3>

          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 transition-colors"
          >
            <Icon.X size={14} />
          </button>
        </div>

        <div className="space-y-4">
          {/* STUDENT AUTOCOMPLETE */}
          <div className="relative">
            <label className="label">Student</label>

            <input
              value={searchStudent}
              onChange={(e) => {
                setSearchStudent(e.target.value);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && filtered.length) {
                  const s = filtered[0];
                  setSelectedStudent(s.id);
                  setSearchStudent(
                    `${s.smer} ${s.indexNumber}/${s.enrollmentYear} ${s.lastName} ${s.firstName}`
                  );
                  setOpen(false);
                }
              }}
              placeholder="Ime, prezime ili indeks..."
              className="input-field"
            />

            {open && (
              <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                {filtered.length === 0 && (
                  <div className="px-3 py-2 text-sm text-gray-400">
                    Nema rezultata
                  </div>
                )}

                {filtered.slice(0, 20).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSelectedStudent(s.id);
                      setSearchStudent(
                        `${s.smer} ${s.indexNumber}/${s.enrollmentYear} ${s.lastName} ${s.firstName}`
                      );
                      setOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex justify-between"
                  >
                    <span>
                      {s.lastName} {s.firstName}
                    </span>

                    <span className="text-gray-400 font-mono text-xs">
                      {s.smer} {s.indexNumber}/{s.enrollmentYear}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* SESSION SELECT */}
          <div>
            <label className="label">Termin</label>

            <select
              value={selectedSession}
              onChange={(e) =>
                setSelectedSession(e.target.value ? Number(e.target.value) : "")
              }
              className="input-field"
            >
              <option value="">— Izaberi termin —</option>

              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  Termin #{s.sessionNumber}
                </option>
              ))}
            </select>
          </div>

          {/* BUTTONS */}
          <div className="flex gap-2 pt-1">
            <Button variant="secondary" fullWidth onClick={onClose}>
              Odustani
            </Button>

            <Button
              variant="primary"
              fullWidth
              onClick={handleSubmit}
              loading={loading}
              disabled={!selectedStudent || !selectedSession}
              icon={<Icon.Plus size={14} />}
            >
              Dodaj prisustvo
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}