import { useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "../ui/Button";
import * as Icon from "../icons";
import type { Student } from "../../models/Student";
import type { Session } from "../../models/Session";

interface Props {
  students: Student[];
  sessions: Session[];
  subjectId: number;
  onAdd: (studentId: number, sessionId: number) => Promise<void>;
  onClose: () => void;
}

export function AddAttendanceModal({ students, sessions, onAdd, onClose }: Props) {
  const [selectedStudent, setSelectedStudent] = useState<number | "">("");
  const [selectedSession, setSelectedSession]  = useState<number | "">("");
  const [loading, setLoading]                  = useState(false);
  const [searchStudent, setSearchStudent]      = useState("");

  const filtered = students.filter((s) => {
    const q = searchStudent.toLowerCase();
    return s.lastName.toLowerCase().includes(q) || s.firstName.toLowerCase().includes(q) || String(s.indexNumber).includes(q);
  });

  const handleSubmit = async () => {
    if (!selectedStudent || !selectedSession) return;
    setLoading(true);
    try { await onAdd(Number(selectedStudent), Number(selectedSession)); onClose(); }
    finally { setLoading(false); }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-xl border border-gray-100 p-6 w-full max-w-md" style={{ animation: "var(--animate-scale-in)" }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-gray-900">Ručno dodaj prisustvo</h3>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400 transition-colors">
            <Icon.X size={14} />
          </button>
        </div>
        <div className="space-y-4">
          <div>
            <label className="label">Pretraži studenta</label>
            <input type="text" value={searchStudent} onChange={(e) => setSearchStudent(e.target.value)} placeholder="Ime, prezime ili indeks..." className="input-field" />
          </div>
          <div>
            <label className="label">Student</label>
            <select value={selectedStudent} onChange={(e) => setSelectedStudent(e.target.value ? Number(e.target.value) : "")} className="input-field">
              <option value="">— Izaberi studenta —</option>
              {filtered.map((s) => <option key={s.id} value={s.id}>{s.lastName} {s.firstName} ({s.indexNumber})</option>)}
            </select>
          </div>
          <div>
            <label className="label">Termin</label>
            <select value={selectedSession} onChange={(e) => setSelectedSession(e.target.value ? Number(e.target.value) : "")} className="input-field">
              <option value="">— Izaberi termin —</option>
              {sessions.map((s) => <option key={s.id} value={s.id}>Termin #{s.sessionNumber}</option>)}
            </select>
          </div>
          <div className="flex gap-2 pt-1">
            <Button variant="secondary" fullWidth onClick={onClose}>Odustani</Button>
            <Button variant="primary" fullWidth onClick={handleSubmit} loading={loading} disabled={!selectedStudent || !selectedSession} icon={<Icon.Plus size={14} />}>
              Dodaj prisustvo
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
