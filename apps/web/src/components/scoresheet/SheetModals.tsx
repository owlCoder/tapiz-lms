import { useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "../ui/Button";
import { Skeleton } from "../ui/Skeleton";
import * as Icon from "../icons";
import { currentAcademicYear } from "../../helpers/scoreSheetHelpers";
import { SheetFull } from "../../models/sheet/SheetFull";
import { SheetSummary } from "../../models/sheet/SheetSummary";
import { scoreSheetService } from "../../services/scoreSheetService";

// ─── Confirm dialog ───────────────────────────────────────────────────────────
export function ConfirmDialog({ title, message, confirmLabel = "Obriši", danger = true, onConfirm, onCancel }: {
  title: string; message: string; confirmLabel?: string; danger?: boolean;
  onConfirm: () => void; onCancel: () => void;
}) {
  return createPortal(
    <div className="fixed inset-0 z-200 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4" style={{ animation: "var(--animate-scale-in)" }}>
        <div className="flex items-start gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${danger ? "bg-red-100" : "bg-amber-100"}`}>
            <Icon.Alert size={18} className={danger ? "text-red-600" : "text-amber-600"} />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
            <p className="text-xs text-gray-500 mt-1">{message}</p>
          </div>
        </div>
        <div className="flex gap-2 pt-1">
          <button onClick={onCancel} className="flex-1 px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600 transition-colors">Otkaži</button>
          <button onClick={onConfirm} className={`flex-1 px-4 py-2 text-sm rounded-lg font-medium text-white transition-colors ${danger ? "bg-red-600 hover:bg-red-700" : "bg-amber-600 hover:bg-amber-700"}`}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ─── NewSheetModal ────────────────────────────────────────────────────────────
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
          <Button variant="secondary" fullWidth onClick={onClose} icon={<Icon.X size={14} />}>Otkaži</Button>
          <Button variant="primary" fullWidth disabled={!name.trim() || !year.trim()} onClick={() => onCreate(name.trim(), year.trim())} icon={<Icon.Plus size={14} />}>Kreiraj</Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ─── TransferWizard ───────────────────────────────────────────────────────────
export function TransferWizard({ sheet, allSheets, onClose, onDone }: {
  sheet: SheetFull; allSheets: SheetSummary[]; onClose: () => void; onDone: () => void;
}) {
  const [sourceId, setSourceId]     = useState<number | "">("");
  const [sourceSheet, setSourceSheet] = useState<SheetFull | null>(null);
  const [mapping, setMapping]       = useState<Record<number, number>>({});
  const [loading, setLoading]       = useState(false);
  const [loadingSrc, setLoadingSrc] = useState(false);
  const [result, setResult]         = useState<{ transferred: number } | null>(null);

  const otherSheets = allSheets.filter(s => s.id !== sheet.id);

  const loadSource = async (id: number) => {
    setLoadingSrc(true);
    try { const r = await scoreSheetService.get(id); setSourceSheet(r.data); setMapping({}); }
    finally { setLoadingSrc(false); }
  };

  const srcCols = sourceSheet?.columns.filter(c => c.type !== "text") ?? [];
  const tgtCols = sheet.columns.filter(c => c.type !== "text");

  const handleTransfer = async () => {
    const cm = Object.entries(mapping).filter(([,t]) => t).map(([s,t]) => ({ sourceColId: Number(s), targetColId: Number(t) }));
    if (!cm.length) return;
    setLoading(true);
    try { const r = await scoreSheetService.transfer(Number(sourceId), sheet.id, cm); setResult(r.data); }
    finally { setLoading(false); }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl" style={{ animation: "var(--animate-scale-in)" }}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div><h2 className="text-base font-semibold text-gray-900">Prenos poena</h2><p className="text-xs text-gray-400 mt-0.5">Kopiraj poene iz prethodne akademske godine</p></div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400"><Icon.X size={16} /></button>
        </div>
        <div className="p-6 space-y-5">
          {result ? (
            <div className="text-center py-4">
              <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3"><Icon.Check size={28} className="text-green-600" /></div>
              <p className="text-lg font-semibold text-gray-900">Prenos završen</p>
              <p className="text-sm text-gray-500 mt-1">Preneto <span className="font-bold text-emerald-600">{result.transferred}</span> vrednosti ćelija</p>
              <Button variant="primary" className="mt-4" onClick={() => { onDone(); onClose(); }} icon={<Icon.Check size={14} />}>Gotovo</Button>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Izvorna tabela</label>
                <select className="input-field" value={sourceId} onChange={e => { setSourceId(Number(e.target.value)); loadSource(Number(e.target.value)); }}>
                  <option value="">— Odaberi —</option>
                  {otherSheets.map(s => <option key={s.id} value={s.id}>{s.name} ({s.academicYear})</option>)}
                </select>
              </div>
              {loadingSrc && (
                <div className="space-y-2 py-2">
                  {[0, 1, 2].map(i => (
                    <div key={i} className="flex items-center gap-3">
                      <Skeleton className="h-8 flex-1 rounded-lg" />
                      <Skeleton className="h-4 w-6" />
                      <Skeleton className="h-8 flex-1 rounded-lg" />
                    </div>
                  ))}
                </div>
              )}
              {sourceSheet && !loadingSrc && (
                <div>
                  <p className="text-xs font-medium text-gray-600 mb-2">Mapiranje kolona</p>
                  {srcCols.length === 0 && <p className="text-xs text-gray-400">Nema numeričkih kolona.</p>}
                  <div className="space-y-2">
                    {srcCols.map(sc => (
                      <div key={sc.id} className="flex items-center gap-3">
                        <div className="flex-1 text-xs bg-gray-50 border border-gray-200 rounded px-2 py-1.5 truncate">{sc.name}</div>
                        <Icon.ArrowRight size={16} className="text-gray-400 shrink-0" />
                        <select className="flex-1 input-field text-xs py-1.5" value={mapping[sc.id] ?? ""} onChange={e => setMapping(p => ({ ...p, [sc.id]: Number(e.target.value) }))}>
                          <option value="">— Ne prenosi —</option>
                          {tgtCols.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex gap-2 pt-2">
                <Button variant="secondary" fullWidth onClick={onClose} icon={<Icon.X size={14} />}>Otkaži</Button>
                <Button variant="primary" fullWidth onClick={handleTransfer}
                  disabled={!sourceId || !Object.values(mapping).filter(Boolean).length}
                  loading={loading} icon={<Icon.Repeat size={14} />}>
                  {loading ? "Prenos..." : "Prenesi poene"}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
