// Modal for creating a new score sheet with a name and academic year.
import { useState } from "react";
import { currentAcademicYear } from "../../../../utils/scoreSheet";
import { X, Plus } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { BaseModal } from "../../../../shared/components/ui/modals/BaseModal";

export function NewSheetModal({ onClose, onCreate }: {
  onClose: () => void; onCreate: (name: string, year: string) => void;
}) {
  const [name, setName] = useState("");
  const [year, setYear] = useState(currentAcademicYear());

  const handleCreate = () => {
    if (name.trim() && year.trim()) {
      onCreate(name.trim(), year.trim());
    }
  };

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      title="Nova tabela"
      subtitle="Kreiranje nove tabele sa kolonama"
      icon={<Plus size={18} className="text-primary-600" />}
    >
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Naziv tabele</label>
          <input
            className="input-field"
            placeholder="npr. Kolokvijum 1"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Akademska godina</label>
          <input
            className="input-field"
            placeholder="npr. 2025-2026"
            value={year}
            onChange={(e) => setYear(e.target.value)}
          />
        </div>
        <div className="flex gap-2 pt-2">
          <Button
            variant="primary"
            fullWidth
            disabled={!name.trim() || !year.trim()}
            onClick={handleCreate}
            icon={<Plus size={14} />}
          >
            Kreiraj
          </Button>
          <Button variant="secondary" fullWidth onClick={onClose} icon={<X size={14} />}>
            Odustani
          </Button>
        </div>
      </div>
    </BaseModal>
  );
}