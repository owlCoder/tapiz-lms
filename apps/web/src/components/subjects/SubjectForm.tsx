import { Spinner } from "../ui/Spinner";
import { CheckCircleIcon } from "../icons/AuthIcons";
import { Icons } from "../icons/LayoutIcons";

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
          <label className="block text-xs font-medium text-gray-600 mb-1">Naziv predmeta</label>
          <input className="input-field" placeholder="npr. Osnove programiranja"
            value={name} onChange={(e) => onNameChange(e.target.value)} />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Šifra predmeta</label>
          <input className="input-field" placeholder="npr. ODP"
            value={code} onChange={(e) => onCodeChange(e.target.value.toUpperCase())} />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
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
        <button onClick={onSubmit} disabled={loading || !name.trim() || !code.trim()} className="btn-primary py-2 px-4 text-sm">
          <CheckCircleIcon />&nbsp;&nbsp;
          {loading ? <Spinner size={14} /> : mode === "edit" ? "Sačuvaj" : "Kreiraj"}
        </button>
        <button onClick={onCancel} className="btn-secondary py-2 px-4 text-sm">
          {Icons.cancel}&nbsp; Odustani
        </button>
      </div>
    </div>
  );
}
