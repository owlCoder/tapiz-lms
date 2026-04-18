// Inline form for creating or editing a subject's name, code, and absence threshold.
import { Check, X } from "../icons";
import { Button } from "../ui/forms/Button";

interface Props {
  mode: "create" | "edit";
  name: string;
  code: string;
  absenceThreshold: number;
  loading: boolean;
  onNameChange: (v: string) => void;
  onCodeChange: (v: string) => void;
  onThresholdChange: (v: number) => void;
  onSubmit: () => void;
  onCancel: () => void;
}

export function SubjectForm({ mode, name, code, absenceThreshold, loading, onNameChange, onCodeChange, onThresholdChange, onSubmit, onCancel }: Props) {
  return (
    <div className="card border-2 border-primary-200">
      <h3 className="text-sm font-semibold text-gray-800 mb-3">
        {mode === "edit" ? "Izmeni predmet" : "Novi predmet"}
      </h3>
      <div className="grid sm:grid-cols-3 gap-3">
        <div>
          <label className="label">Naziv predmeta</label>
          <input className="input-field" placeholder="npr. Osnove programiranja"
            value={name} onChange={(e) => onNameChange(e.target.value)} />
        </div>
        <div>
          <label className="label">Šifra predmeta</label>
          <input className="input-field" placeholder="npr. ODP"
            value={code} onChange={(e) => onCodeChange(e.target.value.toUpperCase())} />
        </div>
        <div>
          <label className="label">
            Maks. broj izostanaka
            <span className="ml-1 text-gray-400 font-normal">— dozvoljeni izostanci</span>
          </label>
          <input
            className="input-field"
            type="number" min={0} max={999} step={1}
            placeholder="npr. 5"
            value={absenceThreshold}
            onChange={(e) => onThresholdChange(Math.max(0, Number(e.target.value)))}
          />
        </div>
      </div>
      <div className="flex gap-2 mt-3">
        <Button
          variant="primary"
          onClick={onSubmit}
          disabled={!name.trim() || !code.trim()}
          loading={loading}
          icon={<Check size={14} />}
        >
          {mode === "edit" ? "Sačuvaj izmene" : "Kreiraj predmet"}
        </Button>
        <Button variant="secondary" onClick={onCancel} icon={<X size={14} />}>
          Odustani
        </Button>
      </div>
    </div>
  );
}
