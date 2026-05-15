import { Check, X } from "../icons";
import { Button } from "../ui/forms/Button";
import { Edit, Plus } from "../icons/ActionIcons";
import { getAcademicYearOptions, getCurrentAcademicYear } from "../../utils/academicYear";
import { smerStyle } from "../../config/smerConfig";

const YEAR_OPTIONS = getAcademicYearOptions(2, 2);

const SMER_OPTIONS = [
  { value: "", label: "Svi smerovi" },
  { value: "PR",  label: "PR — Programiranje" },
  { value: "SI",  label: "SI — Softversko inženjerstvo" },
  { value: "IE",  label: "IE — Informacione tehnologije" },
  { value: "RT",  label: "RT — Računarske tehnike" },
  { value: "EE",  label: "EE — Elektronika" },
  { value: "RN",  label: "RN — Računarske mreže" },
];

interface Props {
  mode: "create" | "edit";
  name: string;
  code: string;
  academicYear: string;
  absenceThreshold: number;
  smer?: string;
  loading: boolean;
  onNameChange: (v: string) => void;
  onCodeChange: (v: string) => void;
  onAcademicYearChange: (v: string) => void;
  onThresholdChange: (v: number) => void;
  onSmerChange?: (v: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
}

export function SubjectForm({
  mode, name, code, academicYear, absenceThreshold, smer = "", loading,
  onNameChange, onCodeChange, onAcademicYearChange, onThresholdChange, onSmerChange,
  onSubmit, onCancel,
}: Props) {
  const currentYear = getCurrentAcademicYear();
  const smerBadge = smer ? smerStyle(smer) : null;

  return (
    <div className="card border-2 border-primary-200">
      <div className="flex items-center gap-3 mb-5">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
          {mode === "edit" ? <Edit size={18} className="text-primary-600" /> : <Plus size={18} className="text-primary-600" />}
        </div>
        <div>
          <h3 className="text-base font-semibold text-gray-900">{mode === "edit" ? "Izmena predmeta" : "Novi predmet"}</h3>
          <p className="text-xs text-primary-600 mt-0.5">Potrebno je uneti podatke za predmet</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="label">Naziv predmeta</label>
          <input className="input-field" placeholder="npr. Osnove programiranja" value={name} onChange={(e) => onNameChange(e.target.value)} />
        </div>
        <div>
          <label className="label">Šifra predmeta</label>
          <input className="input-field" placeholder="npr. ODP" value={code} onChange={(e) => onCodeChange(e.target.value.toUpperCase())} />
        </div>
        <div>
          <label className="label">Akademska godina</label>
          <select className="input-field" value={academicYear || currentYear} onChange={(e) => onAcademicYearChange(e.target.value)}>
            {YEAR_OPTIONS.map((y) => (
              <option key={y} value={y}>{y}{y === currentYear ? " (trenutna)" : ""}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Maks. broj izostanaka<span className="ml-1 text-gray-400 font-normal">— dozvoljeni</span></label>
          <input className="input-field" type="number" min={0} max={999} step={1} placeholder="npr. 5"
            value={absenceThreshold} onChange={(e) => onThresholdChange(Math.max(0, Number(e.target.value)))} />
        </div>
        {mode === "create" && (
          <div className="sm:col-span-2">
            <label className="label">
              Smer
              <span className="ml-1 text-gray-400 font-normal">— ostavite prazno za sve smerove</span>
            </label>
            <div className="flex items-center gap-2">
              <select
                className="input-field flex-1"
                value={smer}
                onChange={(e) => onSmerChange?.(e.target.value)}
              >
                {SMER_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              {smerBadge && (
                <span className={`shrink-0 px-2 py-1 rounded-lg text-xs font-semibold ${smerBadge.bg} ${smerBadge.text}`}>
                  {smer}
                </span>
              )}
            </div>
          </div>
        )}
        {mode === "edit" && (
          <div className="sm:col-span-2 flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-50 border border-gray-200">
            <span className="text-xs text-gray-500">Smer:</span>
            {smer ? (
              <span className={`px-2 py-0.5 rounded-md text-xs font-semibold ${smerBadge?.bg} ${smerBadge?.text}`}>{smer}</span>
            ) : (
              <span className="text-xs text-gray-400 italic">svi smerovi</span>
            )}
            <span className="ml-auto text-xs text-gray-400">nije moguće menjati</span>
          </div>
        )}
      </div>

      <div className="flex gap-2 mt-3">
        <Button variant="primary" onClick={onSubmit} disabled={!name.trim() || !code.trim() || !academicYear} loading={loading} icon={<Check size={14} />} className="w-1/2 sm:w-auto">
          {mode === "edit" ? "Čuvanje izmena" : "Potvrdi"}
        </Button>
        <Button className="w-1/2 sm:w-auto" variant="secondary" onClick={onCancel} icon={<X size={14} />}>Odustani</Button>
      </div>
    </div>
  );
}
