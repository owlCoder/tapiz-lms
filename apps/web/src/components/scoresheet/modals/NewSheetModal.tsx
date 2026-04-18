// Modal for creating a new score sheet with a name and academic year.
import { useState } from "react";
import { createPortal } from "react-dom";
import { currentAcademicYear } from "../../../utils/scoreSheet";
import { X, Plus } from "../../icons";
import { Button } from "../../ui/forms/Button";

export function NewSheetModal({ onClose, onCreate }: {
  onClose: () => void; onCreate: (name: string, year: string) => void;
}) {
  const [name, setName] = useState("");
  const [year, setYear] = useState(currentAcademicYear());
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4" style={{ animation: "var(--animate-scale-in)" }}>
        
        <h2 className="text-base font-semibold text-gray-900">Nova tabela</h2>
        <div><label className="block text-xs font-medium text-gray-600 mb-1">Naziv tabele</label>
          <input autoFocus className="input-field" placeholder="npr. Kolokvijum 1" value={name} onChange={e => setName(e.target.value)}
            onKeyDown={e => e.key === "Enter" && name.trim() && onCreate(name.trim(), year)} /></div>
        <div><label className="block text-xs font-medium text-gray-600 mb-1">Akademska godina</label>
          <input className="input-field" placeholder="npr. 2025-2026" value={year} onChange={e => setYear(e.target.value)} /></div>
        <div className="flex gap-2">
          <Button variant="secondary" fullWidth onClick={onClose} icon={<X size={14} />}>Odustani</Button>
          <Button variant="primary" fullWidth disabled={!name.trim() || !year.trim()} onClick={() => onCreate(name.trim(), year.trim())} icon={<Plus size={14} />}>Kreiraj</Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
