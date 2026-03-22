import { Button } from "../ui/Button";
import * as Icon from "../icons";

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
            Prag odsustva (%)
            <span className="ml-1 text-gray-400 font-normal">— maks. dozvoljeno odsustvo</span>
          </label>
          <input
            className="input-field"
            type="number" min={0} max={100} step={5}
            placeholder="npr. 30"
            value={absenceThreshold}
            onChange={(e) => onThresholdChange(Math.min(100, Math.max(0, Number(e.target.value))))}
          />
        </div>
      </div>
      <div className="flex gap-2 mt-3">
        <Button
          variant="primary"
          onClick={onSubmit}
          disabled={!name.trim() || !code.trim()}
          loading={loading}
          icon={<Icon.Check size={14} />}
        >
          {mode === "edit" ? "Sačuvaj izmene" : "Kreiraj predmet"}
        </Button>
        <Button variant="secondary" onClick={onCancel} icon={<Icon.X size={14} />}>
          Odustani
        </Button>
      </div>
    </div>
  );
}
