import { useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "../ui/Button";
import * as Icon from "../icons";
import type { SheetColumn } from "../../services/scoreSheetService";
import { validateFormula } from "../../helpers/scoreSheetHelpers";

// ─── FormulaBuilder ───────────────────────────────────────────────────────────
function FormulaBuilder({ numCols, formula, onChange }: {
  numCols: SheetColumn[]; formula: string; onChange: (v: string) => void;
}) {
  const insert = (text: string) => {
    onChange(formula + text);
  };
  const ops = ["+", "-", "*", "/", ">=", "<=", "<>\"\"", "SUM()", "IF(,,)"];
  return (
    <div className="space-y-2">
      {numCols.length > 0 && (
        <div>
          <p className="text-[10px] font-medium text-gray-500 mb-1.5">Klikni kolonu da je dodaš u formulu:</p>
          <div className="flex flex-wrap gap-1.5">
            {numCols.map(c => (
              <button key={c.id} type="button" onClick={() => insert(`col${c.id}`)}
                className={`px-2 py-1 rounded text-[11px] font-medium border transition-all hover:scale-105 active:scale-95 ${c.type === "formula" ? "bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100" : "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"}`}
                title={`Umetni col${c.id} (${c.name})`}>
                <span className="opacity-60 text-[9px] mr-0.5">{c.type === "formula" ? "fx" : "#"}</span>
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <div>
        <p className="text-[10px] font-medium text-gray-500 mb-1.5">Operatori:</p>
        <div className="flex flex-wrap gap-1">
          {ops.map(op => (
            <button key={op} type="button"
              onClick={() => insert(op === "SUM()" ? "SUM(" : op === "IF(,,)" ? "IF(" : op)}
              className="px-2 py-0.5 rounded text-[11px] font-mono bg-gray-100 border border-gray-200 text-gray-600 hover:bg-gray-200 transition-colors">
              {op}
            </button>
          ))}
        </div>
      </div>
      <input className="input-field font-mono text-xs w-full" placeholder={'npr. col7 + col8 ili IF(col7<>"", col7, "")'}
        value={formula} onChange={e => onChange(e.target.value)} />
    </div>
  );
}

function FormulaSection({ numCols, formula, formulaError, onChange }: {
  numCols: SheetColumn[]; formula: string; formulaError: string | null; onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-gray-600">Formula</label>
      <FormulaBuilder numCols={numCols} formula={formula} onChange={onChange} />
      {formulaError && <p className="text-[11px] text-red-600 flex items-center gap-1"><Icon.Info size={10} />{formulaError}</p>}
      {formula && !formulaError && <p className="text-[11px] text-emerald-600 flex items-center gap-1"><Icon.Check size={10} />Formula je validna</p>}
      <details className="group">
        <summary className="text-[10px] text-gray-400 cursor-pointer hover:text-gray-600 select-none">Primeri sintakse ▸</summary>
        <div className="mt-1.5 bg-gray-50 rounded-lg p-2.5 text-[10px] text-gray-500 space-y-1">
          <p><span className="font-mono bg-white px-1 rounded border border-gray-200">col7 + col8 + col9</span> — sabiranje</p>
          <p><span className="font-mono bg-white px-1 rounded border border-gray-200">SUM(col7, col8, col9)</span> — isto, zbir</p>
          <p><span className="font-mono bg-white px-1 rounded border border-gray-200">IF(col7&gt;=91, 10, IF(col7&gt;=81, 9, ""))</span> — ocene</p>
        </div>
      </details>
    </div>
  );
}

// ─── AddColumnModal ───────────────────────────────────────────────────────────
export function AddColumnModal({ sheetColumns, onClose, onAdd }: {
  sheetColumns: SheetColumn[];
  onClose: () => void;
  onAdd: (name: string, type: string, maxPoints: number | null, formula: string | null) => void;
}) {
  const [name, setName] = useState("");
  const [type, setType] = useState("number");
  const [maxPoints, setMaxPoints] = useState("");
  const [formula, setFormula] = useState("");
  const [formulaError, setFormulaError] = useState<string | null>(null);

  const numCols = sheetColumns.filter(c => c.type !== "text");
  const colIds  = numCols.map(c => c.id);

  const handleFormulaChange = (v: string) => { setFormula(v); setFormulaError(v.trim() ? validateFormula(v, colIds) : null); };
  const handleAdd = () => {
    if (type === "formula") { const err = validateFormula(formula, colIds); if (err) { setFormulaError(err); return; } }
    onAdd(name.trim(), type, maxPoints ? Number(maxPoints) : null, formula.trim() || null);
  };
  const isValid = !!name.trim() && (type !== "formula" || (!formulaError && !!formula.trim()));

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4" style={{ animation: "var(--animate-scale-in)" }}>
        <h2 className="text-base font-semibold text-gray-900">Dodaj kolonu</h2>
        <div><label className="block text-xs font-medium text-gray-600 mb-1">Naziv</label><input autoFocus className="input-field" placeholder="npr. Ocena" value={name} onChange={e => setName(e.target.value)} /></div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Tip</label>
          <div className="flex gap-2">
            {([ ["number","#","Broj"],["text","T","Tekst"],["formula","fx","Formula"] ] as const).map(([t,badge,label]) => (
              <button key={t} onClick={() => setType(t)} className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-lg border text-xs font-medium transition-all ${type === t ? "border-primary-500 bg-primary-50 text-primary-700" : "border-gray-200 text-gray-500 hover:border-gray-300"}`}>
                <span className="text-base font-bold">{badge}</span>{label}
              </button>
            ))}
          </div>
        </div>
        {type === "number" && <div><label className="block text-xs font-medium text-gray-600 mb-1">Maks. poena (opciono)</label><input type="number" className="input-field" placeholder="npr. 20" value={maxPoints} onChange={e => setMaxPoints(e.target.value)} /></div>}
        {type === "formula" && <FormulaSection numCols={numCols} formula={formula} formulaError={formulaError} onChange={handleFormulaChange} />}
        <div className="flex gap-2">
          <Button variant="secondary" fullWidth onClick={onClose} icon={<Icon.X size={14} />}>Otkaži</Button>
          <Button variant="primary" fullWidth disabled={!isValid} onClick={handleAdd} icon={<Icon.Plus size={14} />}>Dodaj</Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ─── EditColumnModal ──────────────────────────────────────────────────────────
export function EditColumnModal({ col, sheetColumns, onClose, onSave }: {
  col: SheetColumn;
  sheetColumns: SheetColumn[];
  onClose: () => void;
  onSave: (colId: number, updates: { name: string; type: string; maxPoints: number | null; formula: string | null }) => void;
}) {
  const [name, setName]           = useState(col.name);
  const [type, setType]           = useState(col.type);
  const [maxPoints, setMaxPoints] = useState(col.maxPoints != null ? String(col.maxPoints) : "");
  const [formula, setFormula]     = useState(col.formula ?? "");
  const [formulaError, setFormulaError] = useState<string | null>(null);

  const numCols = sheetColumns.filter(c => c.type !== "text" && c.id !== col.id);
  const colIds  = numCols.map(c => c.id);

  const handleFormulaChange = (v: string) => { setFormula(v); setFormulaError(v.trim() ? validateFormula(v, colIds) : null); };
  const handleSave = () => {
    if (type === "formula") { const err = validateFormula(formula, colIds); if (err) { setFormulaError(err); return; } }
    onSave(col.id, { name: name.trim(), type, maxPoints: maxPoints ? Number(maxPoints) : null, formula: type === "formula" ? formula.trim() : null });
  };
  const isValid = !!name.trim() && (type !== "formula" || (!formulaError && !!formula.trim()));

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4" style={{ animation: "var(--animate-scale-in)" }}>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900">Izmeni kolonu</h2>
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400"><Icon.X size={14} /></button>
        </div>
        <div><label className="block text-xs font-medium text-gray-600 mb-1">Naziv</label><input autoFocus className="input-field" value={name} onChange={e => setName(e.target.value)} /></div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Tip</label>
          <div className="flex gap-2">
            {([ ["number","#","Broj"],["text","T","Tekst"],["formula","fx","Formula"] ] as const).map(([t,badge,label]) => (
              <button key={t} onClick={() => setType(t)} className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-lg border text-xs font-medium transition-all ${type === t ? "border-primary-500 bg-primary-50 text-primary-700" : "border-gray-200 text-gray-500 hover:border-gray-300"}`}>
                <span className="text-base font-bold">{badge}</span>{label}
              </button>
            ))}
          </div>
        </div>
        {type === "number" && <div><label className="block text-xs font-medium text-gray-600 mb-1">Maks. poena (opciono)</label><input type="number" className="input-field" placeholder="npr. 20" value={maxPoints} onChange={e => setMaxPoints(e.target.value)} /></div>}
        {type === "formula" && <FormulaSection numCols={numCols} formula={formula} formulaError={formulaError} onChange={handleFormulaChange} />}
        <div className="flex gap-2 pt-1">
          <button onClick={onClose} className="flex-1 px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50">Otkaži</button>
          <Button variant="primary" fullWidth disabled={!isValid} onClick={handleSave} icon={<Icon.Check size={14} />}>Sačuvaj izmene</Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
