import { useState, useEffect, useCallback, useRef, memo } from "react";
import { createPortal } from "react-dom";
import { useToast } from "../../hooks/useToast";
import { Toast } from "../../components/ui/Toast";
import Layout from "../../components/Layout";
import { SubjectSelector } from "../../components/ui/SubjectSelector";
import { PageHeader } from "../../components/shared/PageHeader";
import { Spinner } from "../../components/ui/Spinner";
import { scoreSheetService, type SheetFull, type SheetColumn, type SheetSummary } from "../../services/scoreSheetService";

// ─── helpers ────────────────────────────────────────────────────────────────

function currentAcademicYear() {
  const now = new Date();
  const y = now.getFullYear();
  return now.getMonth() >= 8 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}

function numVal(v: string | undefined) {
  const n = parseFloat(v ?? "");
  return isNaN(n) ? null : n;
}

// ─── Formula evaluator ───────────────────────────────────────────────────────
// Supports: col9 + col10 + col11 (arithmetic), SUM(colX,colY), nested IF().
// Key fix: parseFloat("21+3") = 21 (wrong). We must substitute colX INSIDE
// evalExpr, not before, so the JS fallback gets the full numeric expression.

function evalFormula(formula: string, colValues: Record<number, number>): number | null {
  function evalExpr(expr: string): number {
    expr = expr.trim();

    // SUM(a, b, ...)
    if (/^SUM\s*\(/i.test(expr)) {
      const args = getArgs(expr.slice(expr.indexOf("(") + 1));
      return args.reduce((acc, a) => acc + evalExpr(a), 0);
    }

    // IF(cond, trueVal, falseVal)
    if (/^IF\s*\(/i.test(expr)) {
      const args = getArgs(expr.slice(expr.indexOf("(") + 1));
      if (args.length < 3) return 0;
      return evalCondition(args[0]) ? evalExpr(args[1]) : evalExpr(args[2]);
    }

    // "" / '' → 0
    if (expr === '""' || expr === "''" || expr === "") return 0;

    // Substitute colX with numeric values
    const substituted = expr.replace(/col(\d+)/gi, (_m, id) => {
      const v = colValues[Number(id)];
      return v !== undefined ? String(v) : "0";
    });

    // Pure numeric literal
    const n = parseFloat(substituted);
    if (!isNaN(n) && String(n) === substituted.trim()) return n;

    // Arithmetic expression — evaluate via JS (handles "21 + 3 + 5 + 22")
    try {
      const r = new Function(`return (${substituted})`)();
      return typeof r === "number" && isFinite(r) ? r : 0;
    } catch { return 0; }
  }

  function evalCondition(cond: string): boolean {
    // Substitute colX first
    let c = cond.trim().replace(/col(\d+)/gi, (_m, id) => {
      const v = colValues[Number(id)];
      return v !== undefined ? String(v) : "0";
    });
    c = c.replace(/<>\s*""/g, "!==0").replace(/<>\s*''/g, "!==0");
    c = c.replace(/([^!<>=])=(?!=)/g, "$1===");
    c = c.replace(/<>/g, "!==");
    try {
      return !!new Function(`return (${c})`)();
    } catch { return false; }
  }

  function getArgs(src: string): string[] {
    const args: string[] = [];
    let depth = 0, cur = "";
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (ch === "(") { depth++; cur += ch; }
      else if (ch === ")") {
        if (depth === 0) { if (cur.trim()) args.push(cur.trim()); return args; }
        depth--; cur += ch;
      } else if (ch === "," && depth === 0) {
        args.push(cur.trim()); cur = "";
      } else { cur += ch; }
    }
    if (cur.trim()) args.push(cur.trim());
    return args;
  }

  try {
    const result = evalExpr(formula.trim());
    return isFinite(result) ? result : null;
  } catch { return null; }
}

function validateFormula(formula: string, colIds: number[]): string | null {
  if (!formula.trim()) return "Formula ne sme biti prazna.";
  const refs = [...formula.matchAll(/col(\d+)/gi)].map(m => Number(m[1]));
  const missing = refs.filter(id => !colIds.includes(id));
  if (missing.length > 0) return `Nepostojeće kolone: ${missing.map(id => `col${id}`).join(", ")}`;
  const dummy: Record<number, number> = {};
  colIds.forEach(id => { dummy[id] = 50; });
  try { evalFormula(formula, dummy); return null; }
  catch { return "Formula je nevažeća — proveriti sintaksu."; }
}

// ─── Recompute all formula columns for one row ───────────────────────────────
// Multi-pass: formula cols can reference other formula cols.
// We run up to N passes until no values change (handles dependency chains).

function applyFormulas(cells: Record<number, string>, columns: SheetColumn[]): Record<number, string> {
  const result = { ...cells };
  const formulaCols = columns.filter(c => c.type === "formula" && c.formula);
  if (formulaCols.length === 0) return result;

  // Build colValues from ALL columns including already-computed formula cols
  const buildColValues = () => {
    const cv: Record<number, number> = {};
    columns.forEach(c => {
      const v = numVal(result[c.id]);
      if (v !== null) cv[c.id] = v;
    });
    return cv;
  };

  // Up to 5 passes to resolve chains (A→B→C etc.)
  for (let pass = 0; pass < 5; pass++) {
    let changed = false;
    const colValues = buildColValues();
    formulaCols.forEach(fc => {
      const computed = evalFormula(fc.formula!, colValues);
      const newVal = computed !== null ? String(computed) : "";
      if (newVal !== result[fc.id]) {
        result[fc.id] = newVal;
        changed = true;
      }
    });
    if (!changed) break;
  }
  return result;
}

// ─── Confirm dialog (replaces browser confirm()) ────────────────────────────

function ConfirmDialog({ title, message, confirmLabel = "Obriši", danger = true, onConfirm, onCancel }: {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return createPortal(
    <div className="fixed inset-0 z-200 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4" style={{ animation: "var(--animate-scale-in)" }}>
        <div className="flex items-start gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${danger ? "bg-red-100" : "bg-amber-100"}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={danger ? "#dc2626" : "#d97706"} strokeWidth="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
            <p className="text-xs text-gray-500 mt-1">{message}</p>
          </div>
        </div>
        <div className="flex gap-2 pt-1">
          <button onClick={onCancel} className="flex-1 px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600 transition-colors">
            Otkaži
          </button>
          <button
            onClick={onConfirm}
            className={`flex-1 px-4 py-2 text-sm rounded-lg font-medium text-white transition-colors ${danger ? "bg-red-600 hover:bg-red-700" : "bg-amber-600 hover:bg-amber-700"}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  , document.body);
}

// ─── Column header cell ──────────────────────────────────────────────────────

const ColHeader = memo(({
  col, onRename, onDelete, onToggleHide, onEdit, dragging, onDragStart, onDragOver, onDrop,
}: {
  col: SheetColumn;
  onRename: (id: number, name: string) => void;
  onDelete: (id: number) => void;
  onToggleHide: (id: number, v: boolean) => void;
  onEdit: (col: SheetColumn) => void;
  dragging: boolean;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: () => void;
}) => {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(col.name);
  const [menu, setMenu] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });
  const menuRef = useRef<HTMLDivElement>(null);
  const btnRef  = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const openMenu = () => {
    if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const menuWidth = 192; // w-48
      // Align right edge of menu to right edge of button, but don't go off-screen left
      const left = Math.max(8, rect.right - menuWidth);
      setMenuPos({ top: 0, left });
    }
    setMenu(true);
  };

  const commit = () => {
    setEditing(false);
    if (val.trim() && val !== col.name) onRename(col.id, val.trim());
  };

  const typeColor = col.type === "formula" ? "text-blue-600" : col.type === "text" ? "text-sky-600" : "text-emerald-600";
  const typeBg    = col.type === "formula" ? "bg-blue-50"   : col.type === "text" ? "bg-sky-50"   : "bg-emerald-50";

  return (
    <th
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`relative select-none border-b border-r border-gray-200 bg-gray-50 px-0 py-0 text-left font-medium text-gray-700 text-xs whitespace-nowrap transition-all ${dragging ? "opacity-40 bg-primary-50" : ""}`}
      style={{ minWidth: 120, maxWidth: 200 }}
    >
      <div className="flex items-center gap-1 px-3 py-2">
        <span className={`text-[10px] font-bold px-1 py-0.5 rounded ${typeBg} ${typeColor} shrink-0`}>
          {col.type === "formula" ? "fx" : col.type === "text" ? "T" : "#"}
        </span>
        {editing ? (
          <input
            autoFocus value={val}
            onChange={(e) => setVal(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") { setVal(col.name); setEditing(false); } }}
            className="flex-1 bg-white border border-primary-400 rounded px-1 py-0 text-xs outline-none w-full"
          />
        ) : (
          <span className="flex-1 cursor-text truncate" onDoubleClick={() => setEditing(true)}>{col.name}</span>
        )}
        {col.maxPoints != null && (
          <span className="text-[10px] text-gray-400 shrink-0">/{col.maxPoints}</span>
        )}
        <div className="relative shrink-0" ref={menuRef}>
          <button
            ref={btnRef}
            onClick={openMenu}
            className="w-5 h-5 flex items-center justify-center rounded hover:bg-gray-200 text-gray-400 hover:text-gray-700 transition-colors"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/>
            </svg>
          </button>
          {menu && (
            <div className="fixed z-50 bg-white border border-gray-200 rounded-lg shadow-xl py-1 w-48 text-xs"
              style={{ top: menuPos.top, left: menuPos.left }}
            >
              <button
                className="w-full text-left px-3 py-2 hover:bg-gray-50 flex items-center gap-2 text-gray-700"
                onClick={() => { setEditing(true); setMenu(false); }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
                Preimenuj
              </button>
              <button
                className="w-full text-left px-3 py-2 hover:bg-primary-50 flex items-center gap-2 text-primary-700"
                onClick={() => { onEdit(col); setMenu(false); }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                </svg>
                Izmeni kolonu
              </button>
              <button
                className="w-full text-left px-3 py-2 hover:bg-amber-50 flex items-center gap-2 text-amber-700"
                onClick={() => { onToggleHide(col.id, true); setMenu(false); }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                  <line x1="1" y1="1" x2="23" y2="23"/>
                </svg>
                Sakrij kolonu
              </button>
              <hr className="my-1 border-gray-100" />
              <button
                className="w-full text-left px-3 py-2 hover:bg-red-50 text-red-600 flex items-center gap-2"
                onClick={() => { onDelete(col.id); setMenu(false); }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6"/>
                  <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                  <path d="M10 11v6M14 11v6"/>
                </svg>
                Obriši kolonu
              </button>
            </div>
          )}
        </div>
      </div>
    </th>
  );
});

// ─── Editable cell ───────────────────────────────────────────────────────────

const Cell = memo(({
  value, isFormula, isText, rowId, colId, onSave,
}: {
  value: string; isFormula: boolean; isText: boolean;
  rowId: number; colId: number; onSave: (rowId: number, colId: number, v: string) => void;
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  useEffect(() => { setDraft(value); }, [value]);
  const commit = () => { setEditing(false); if (draft !== value) onSave(rowId, colId, draft); };

  if (isFormula) {
    const n = numVal(value);
    return (
      <td className="border-b border-r border-gray-100 px-3 py-2 text-xs text-center bg-blue-50/40">
        <span className="font-semibold text-blue-700">{n != null ? n.toFixed(2).replace(/\.?0+$/, "") : "—"}</span>
      </td>
    );
  }
  return (
    <td className="border-b border-r border-gray-100 px-0 py-0 text-xs" onDoubleClick={() => setEditing(true)}>
      {editing ? (
        <input autoFocus value={draft} type={isText ? "text" : "number"}
          onChange={(e) => setDraft(e.target.value)} onBlur={commit}
          onKeyDown={(e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") { setDraft(value); setEditing(false); } }}
          className="w-full h-full px-3 py-2 bg-primary-50 border-2 border-primary-400 outline-none text-gray-900" style={{ minWidth: 80 }}
        />
      ) : (
        <div className={`px-3 py-2 cursor-default min-h-8 ${!value ? "text-gray-300" : "text-gray-800"}`}>{value || "—"}</div>
      )}
    </td>
  );
});

// ─── Statistics panel ────────────────────────────────────────────────────────

function StatsPanel({ sheet }: { sheet: SheetFull }) {
  const numCols = sheet.columns.filter((c) => c.type !== "text");
  if (numCols.length === 0) return <div className="text-center text-gray-400 py-6 text-sm">Nema numeričkih kolona za statistiku.</div>;
  return (
    <div className="space-y-4">
      {numCols.map((col) => {
        const vals = sheet.rows.map((r) => numVal(r.computedCells[col.id])).filter((v): v is number => v !== null);
        if (!vals.length) return null;
        const sum = vals.reduce((a, b) => a + b, 0), avg = sum / vals.length;
        const max = Math.max(...vals), min = Math.min(...vals);
        const pass = col.maxPoints != null ? vals.filter(v => v >= col.maxPoints! * 0.5).length : null;
        const pct  = col.maxPoints != null ? Math.round((avg / col.maxPoints) * 100) : null;
        const buckets = [0, 0, 0, 0];
        if (col.maxPoints) vals.forEach(v => { const p = v / col.maxPoints!; if (p < 0.25) buckets[0]++; else if (p < 0.5) buckets[1]++; else if (p < 0.75) buckets[2]++; else buckets[3]++; });
        const maxB = Math.max(...buckets, 1);
        return (
          <div key={col.id} className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-gray-800">{col.name}</p>
              {col.maxPoints && <span className="text-xs text-gray-400">max {col.maxPoints} poena</span>}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              <div className="text-center p-2 bg-gray-50 rounded-lg"><p className="text-lg font-bold text-primary-700">{avg.toFixed(1)}</p><p className="text-[10px] text-gray-400 uppercase tracking-wide">Prosek</p></div>
              <div className="text-center p-2 bg-gray-50 rounded-lg"><p className="text-lg font-bold text-emerald-600">{max}</p><p className="text-[10px] text-gray-400 uppercase tracking-wide">Maks</p></div>
              <div className="text-center p-2 bg-gray-50 rounded-lg"><p className="text-lg font-bold text-amber-600">{min}</p><p className="text-[10px] text-gray-400 uppercase tracking-wide">Min</p></div>
              {pass !== null && <div className="text-center p-2 bg-gray-50 rounded-lg"><p className="text-lg font-bold text-sky-600">{pass}/{vals.length}</p><p className="text-[10px] text-gray-400 uppercase tracking-wide">Prošlo 50%</p></div>}
            </div>
            {pct !== null && <div className="mb-3"><div className="flex justify-between text-xs text-gray-500 mb-1"><span>Prosečan učinak</span><span>{pct}%</span></div><div className="w-full bg-gray-100 rounded-full h-2"><div className="h-2 rounded-full" style={{ width: `${pct}%`, backgroundColor: pct >= 70 ? "#16a34a" : pct >= 50 ? "#d97706" : "#dc2626" }} /></div></div>}
            {col.maxPoints != null && <div><p className="text-[10px] text-gray-400 uppercase tracking-wide mb-2">Distribucija</p><div className="flex items-end gap-1 h-12">{buckets.map((b, i) => { const labels=["0–25%","25–50%","50–75%","75–100%"], colors=["#f87171","#fb923c","#facc15","#4ade80"]; return (<div key={i} className="flex-1 flex flex-col items-center gap-0.5"><span className="text-[9px] text-gray-500">{b}</span><div className="w-full rounded-t" style={{ height: `${Math.round((b/maxB)*36)+4}px`, backgroundColor: colors[i] }} /><span className="text-[8px] text-gray-400">{labels[i]}</span></div>); })}</div></div>}
          </div>
        );
      })}
    </div>
  );
}

// ─── Transfer wizard ─────────────────────────────────────────────────────────

function TransferWizard({ sheet, allSheets, onClose, onDone }: { sheet: SheetFull; allSheets: SheetSummary[]; onClose: () => void; onDone: () => void; }) {
  const [sourceId, setSourceId] = useState<number | "">("");
  const [sourceSheet, setSourceSheet] = useState<SheetFull | null>(null);
  const [mapping, setMapping] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(false);
  const [loadingSrc, setLoadingSrc] = useState(false);
  const [result, setResult] = useState<{ transferred: number } | null>(null);
  const otherSheets = allSheets.filter(s => s.id !== sheet.id);
  const loadSource = async (id: number) => { setLoadingSrc(true); try { const r = await scoreSheetService.get(id); setSourceSheet(r.data); setMapping({}); } finally { setLoadingSrc(false); } };
  const handleSourceChange = (id: number) => { setSourceId(id); loadSource(id); };
  const srcCols = sourceSheet?.columns.filter(c => c.type !== "text") ?? [];
  const tgtCols = sheet.columns.filter(c => c.type !== "text");
  const handleTransfer = async () => {
    const cm = Object.entries(mapping).filter(([,t]) => t).map(([s,t]) => ({ sourceColId: Number(s), targetColId: Number(t) }));
    if (!cm.length) return;
    setLoading(true);
    try { const r = await scoreSheetService.transfer(Number(sourceId), sheet.id, cm); setResult(r.data); } finally { setLoading(false); }
  };
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl" style={{ animation: "var(--animate-scale-in)" }}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div><h2 className="text-base font-semibold text-gray-900">Prenos poena</h2><p className="text-xs text-gray-400 mt-0.5">Kopiraj poene iz prethodne akademske godine</p></div>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
        </div>
        <div className="p-6 space-y-5">
          {result ? (
            <div className="text-center py-4">
              <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg></div>
              <p className="text-lg font-semibold text-gray-900">Prenos završen</p>
              <p className="text-sm text-gray-500 mt-1">Preneto <span className="font-bold text-emerald-600">{result.transferred}</span> vrednosti ćelija</p>
              <button onClick={() => { onDone(); onClose(); }} className="btn-primary mt-4 px-6 py-2 text-sm">Gotovo</button>
            </div>
          ) : (
            <>
              <div><label className="block text-xs font-medium text-gray-600 mb-1.5">Izvorna tabela</label><select className="input-field" value={sourceId} onChange={e => handleSourceChange(Number(e.target.value))}><option value="">— Odaberi —</option>{otherSheets.map(s => <option key={s.id} value={s.id}>{s.name} ({s.academicYear})</option>)}</select></div>
              {loadingSrc && <div className="text-center py-4"><Spinner className="mx-auto" /></div>}
              {sourceSheet && !loadingSrc && (
                <div><p className="text-xs font-medium text-gray-600 mb-2">Mapiranje kolona</p>
                  {srcCols.length === 0 && <p className="text-xs text-gray-400">Nema numeričkih kolona.</p>}
                  <div className="space-y-2">{srcCols.map(sc => (<div key={sc.id} className="flex items-center gap-3"><div className="flex-1 text-xs bg-gray-50 border border-gray-200 rounded px-2 py-1.5 truncate">{sc.name}</div><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg><select className="flex-1 input-field text-xs py-1.5" value={mapping[sc.id] ?? ""} onChange={e => setMapping(p => ({ ...p, [sc.id]: Number(e.target.value) }))}><option value="">— Ne prenosi —</option>{tgtCols.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>))}</div>
                </div>
              )}
              <div className="flex gap-2 pt-2">
                <button onClick={onClose} className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50">Otkaži</button>
                <button onClick={handleTransfer} disabled={loading || !sourceId || !Object.values(mapping).filter(Boolean).length} className="flex-1 flex items-center justify-center gap-1.5 btn-primary py-2 text-sm">
                  {loading ? <><Spinner size={14} />Prenos...</> : <>Prenesi poene</>}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  , document.body);
}

// ─── New sheet modal ─────────────────────────────────────────────────────────

function NewSheetModal({ onClose, onCreate }: { onClose: () => void; onCreate: (name: string, year: string) => void }) {
  const [name, setName] = useState(""); const [year, setYear] = useState(currentAcademicYear());
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4" style={{ animation: "var(--animate-scale-in)" }}>
        <h2 className="text-base font-semibold text-gray-900">Nova tabela</h2>
        <div><label className="block text-xs font-medium text-gray-600 mb-1">Naziv tabele</label><input autoFocus className="input-field" placeholder="npr. Kolokvijum 1" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === "Enter" && name.trim() && onCreate(name.trim(), year)} /></div>
        <div><label className="block text-xs font-medium text-gray-600 mb-1">Akademska godina</label><input className="input-field" placeholder="npr. 2025-2026" value={year} onChange={e => setYear(e.target.value)} /></div>
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50">Otkaži</button>
          <button disabled={!name.trim() || !year.trim()} onClick={() => onCreate(name.trim(), year.trim())} className="flex-1 flex items-center justify-center gap-1.5 btn-primary py-2 text-sm">Kreiraj</button>
        </div>
      </div>
    </div>
  , document.body);
}

// ─── Formula builder ─────────────────────────────────────────────────────────
// Clickable column chips + operator buttons that insert into the formula input.

function FormulaBuilder({ numCols, formula, onChange }: {
  numCols: SheetColumn[];
  formula: string;
  onChange: (v: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const insert = (text: string) => {
    const el = inputRef.current;
    if (!el) { onChange(formula + text); return; }
    const start = el.selectionStart ?? formula.length;
    const end   = el.selectionEnd   ?? formula.length;
    const next  = formula.slice(0, start) + text + formula.slice(end);
    onChange(next);
    // Restore cursor after React re-render
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + text.length, start + text.length);
    });
  };

  const ops = ["+", "-", "*", "/", ">=", "<=", "<>\"\"", "SUM()", "IF(,,)"];

  return (
    <div className="space-y-2">
      {/* Column chips */}
      {numCols.length > 0 && (
        <div>
          <p className="text-[10px] font-medium text-gray-500 mb-1.5">Klikni kolonu da je dodaš u formulu:</p>
          <div className="flex flex-wrap gap-1.5">
            {numCols.map(c => (
              <button
                key={c.id}
                type="button"
                onClick={() => insert(`col${c.id}`)}
                className={`px-2 py-1 rounded text-[11px] font-medium border transition-all hover:scale-105 active:scale-95 ${
                  c.type === "formula"
                    ? "bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100"
                    : "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                }`}
                title={`Umetni col${c.id} (${c.name})`}
              >
                <span className="opacity-60 text-[9px] mr-0.5">{c.type === "formula" ? "fx" : "#"}</span>
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}
      {/* Operator chips */}
      <div>
        <p className="text-[10px] font-medium text-gray-500 mb-1.5">Operatori:</p>
        <div className="flex flex-wrap gap-1">
          {ops.map(op => (
            <button
              key={op}
              type="button"
              onClick={() => insert(op === "SUM()" ? "SUM(" : op === "IF(,,)" ? "IF(" : op)}
              className="px-2 py-0.5 rounded text-[11px] font-mono bg-gray-100 border border-gray-200 text-gray-600 hover:bg-gray-200 transition-colors"
            >
              {op}
            </button>
          ))}
        </div>
      </div>
      {/* Text input */}
      <input
        ref={inputRef}
        className={`input-field font-mono text-xs w-full`}
        placeholder={'npr. col7 + col8 ili IF(col7<>"", col7, "")'}
        value={formula}
        onChange={e => onChange(e.target.value)}
      />
    </div>
  );
}

// ─── Shared formula section (builder + validation feedback + syntax ref) ─────

function FormulaSection({ numCols, formula, formulaError, onChange }: {
  numCols: SheetColumn[];
  formula: string;
  formulaError: string | null;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-gray-600">Formula</label>
      <FormulaBuilder numCols={numCols} formula={formula} onChange={onChange} />
      {formulaError && (
        <p className="text-[11px] text-red-600 flex items-center gap-1">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          {formulaError}
        </p>
      )}
      {formula && !formulaError && (
        <p className="text-[11px] text-emerald-600 flex items-center gap-1">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          Formula je validna
        </p>
      )}
      <details className="group">
        <summary className="text-[10px] text-gray-400 cursor-pointer hover:text-gray-600 select-none">
          Primeri sintakse ▸
        </summary>
        <div className="mt-1.5 bg-gray-50 rounded-lg p-2.5 text-[10px] text-gray-500 space-y-1">
          <p><span className="font-mono bg-white px-1 rounded border border-gray-200">col7 + col8 + col9</span> — sabiranje</p>
          <p><span className="font-mono bg-white px-1 rounded border border-gray-200">SUM(col7, col8, col9)</span> — isto, zbir</p>
          <p><span className="font-mono bg-white px-1 rounded border border-gray-200">col7 + col8 * 0.5</span> — sa koeficijentom</p>
          <p><span className="font-mono bg-white px-1 rounded border border-gray-200">IF(col7&gt;=91, 10, IF(col7&gt;=81, 9, ""))</span> — ocene</p>
          <p><span className="font-mono bg-white px-1 rounded border border-gray-200">IF(col7&lt;&gt;"", col7 + col8, "")</span> — preskoči prazne</p>
        </div>
      </details>
    </div>
  );
}

// ─── Add column modal ────────────────────────────────────────────────────────

function AddColumnModal({ sheetColumns, onClose, onAdd }: {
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
            {([["number","#","Broj"],["text","T","Tekst"],["formula","fx","Formula"]] as const).map(([t,badge,label]) => (
              <button key={t} onClick={() => setType(t)} className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-lg border text-xs font-medium transition-all ${type === t ? "border-primary-500 bg-primary-50 text-primary-700" : "border-gray-200 text-gray-500 hover:border-gray-300"}`}>
                <span className="text-base font-bold">{badge}</span>{label}
              </button>
            ))}
          </div>
        </div>
        {type === "number" && <div><label className="block text-xs font-medium text-gray-600 mb-1">Maks. poena (opciono)</label><input type="number" className="input-field" placeholder="npr. 20" value={maxPoints} onChange={e => setMaxPoints(e.target.value)} /></div>}
        {type === "formula" && (
          <FormulaSection
            numCols={numCols}
            formula={formula}
            formulaError={formulaError}
            onChange={handleFormulaChange}
          />
        )}
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50">Otkaži</button>
          <button disabled={!isValid} onClick={handleAdd} className="flex-1 flex items-center justify-center gap-1.5 btn-primary py-2 text-sm">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>Dodaj
          </button>
        </div>
      </div>
    </div>
  , document.body);
}

// ─── Edit column modal ────────────────────────────────────────────────────────

function EditColumnModal({ col, sheetColumns, onClose, onSave }: {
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

  // All numeric cols except the current one being edited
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
          <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div><label className="block text-xs font-medium text-gray-600 mb-1">Naziv</label><input autoFocus className="input-field" value={name} onChange={e => setName(e.target.value)} /></div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Tip</label>
          <div className="flex gap-2">
            {([["number","#","Broj"],["text","T","Tekst"],["formula","fx","Formula"]] as const).map(([t,badge,label]) => (
              <button key={t} onClick={() => setType(t)} className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-lg border text-xs font-medium transition-all ${type === t ? "border-primary-500 bg-primary-50 text-primary-700" : "border-gray-200 text-gray-500 hover:border-gray-300"}`}>
                <span className="text-base font-bold">{badge}</span>{label}
              </button>
            ))}
          </div>
        </div>
        {type === "number" && <div><label className="block text-xs font-medium text-gray-600 mb-1">Maks. poena (opciono)</label><input type="number" className="input-field" placeholder="npr. 20" value={maxPoints} onChange={e => setMaxPoints(e.target.value)} /></div>}
        {type === "formula" && (
          <FormulaSection
            numCols={numCols}
            formula={formula}
            formulaError={formulaError}
            onChange={handleFormulaChange}
          />
        )}
        <div className="flex gap-2 pt-1">
          <button onClick={onClose} className="flex-1 px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50">Otkaži</button>
          <button disabled={!isValid} onClick={handleSave} className="flex-1 btn-primary py-2 text-sm">Sačuvaj izmene</button>
        </div>
      </div>
    </div>
  , document.body);
}

// ─── Main page ───────────────────────────────────────────────────────────────

export default function ScoreSheetsPage() {
  const [subjectId, setSubjectId]         = useState<number | null>(null);
  const [sheets, setSheets]               = useState<SheetSummary[]>([]);
  const [activeSheetId, setActiveSheetId] = useState<number | null>(null);
  const [sheet, setSheet]                 = useState<SheetFull | null>(null);
  const [loading, setLoading]             = useState(false);
  const [loadingSheet, setLoadingSheet]   = useState(false);
  const [activeTab, setActiveTab]         = useState<"grid" | "stats">("grid");
  const [showNewSheet, setShowNewSheet]   = useState(false);
  const [showAddCol, setShowAddCol]       = useState(false);
  const [showTransfer, setShowTransfer]   = useState(false);
  const [editingCol, setEditingCol]       = useState<SheetColumn | null>(null);
  const [savingCell, setSavingCell]       = useState(false);
  const [dragColId, setDragColId]         = useState<number | null>(null);
  const [dragOverColId, setDragOverColId] = useState<number | null>(null);
  // Confirm dialog state
  const [confirm, setConfirm] = useState<{ title: string; message: string; onConfirm: () => void } | null>(null);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const { toast, showToast } = useToast();

  const loadSheets = useCallback(async (id: number) => {
    setLoading(true);
    try {
      const res = await scoreSheetService.list(id);
      setSheets(res.data);
      if (res.data.length > 0 && !activeSheetId) setActiveSheetId(res.data[0].id);
    } finally { setLoading(false); }
  }, [activeSheetId]);

  const loadSheet = useCallback(async (id: number) => {
    setLoadingSheet(true);
    try {
      const res = await scoreSheetService.get(id);
      const data = res.data;
      // Recompute formulas on load to fix any stale server values
      const rows = data.rows.map(row => ({ ...row, computedCells: applyFormulas({ ...row.computedCells }, data.columns) }));
      setSheet({ ...data, rows });
    } finally { setLoadingSheet(false); }
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (subjectId) { setActiveSheetId(null); setSheet(null); loadSheets(subjectId); } }, [subjectId]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (activeSheetId) loadSheet(activeSheetId); }, [activeSheetId]);

  // ── Cell save — optimistic + live formula recompute ──────────────────────
  const handleCellSave = useCallback((rowId: number, colId: number, value: string) => {
    setSheet(prev => {
      if (!prev) return prev;
      const rows = prev.rows.map(r => {
        if (r.id !== rowId) return r;
        return { ...r, computedCells: applyFormulas({ ...r.computedCells, [colId]: value }, prev.columns) };
      });
      return { ...prev, rows };
    });
    saveQueue.current = saveQueue.current.then(async () => {
      setSavingCell(true);
      try { await scoreSheetService.setCell(rowId, colId, value); }
      finally { setSavingCell(false); }
    });
  }, []);

  const handleRenameCol = useCallback(async (colId: number, name: string) => {
    await scoreSheetService.updateColumn(colId, { name });
    setSheet(prev => prev ? { ...prev, columns: prev.columns.map(c => c.id === colId ? { ...c, name } : c) } : prev);
  }, []);

  const handleToggleHide = useCallback(async (colId: number, isHidden: boolean) => {
    await scoreSheetService.updateColumn(colId, { isHidden });
    setSheet(prev => prev ? { ...prev, columns: prev.columns.map(c => c.id === colId ? { ...c, isHidden } : c) } : prev);
  }, []);

  const handleDeleteCol = useCallback((colId: number) => {
    setConfirm({
      title: "Obriši kolonu",
      message: "Ova akcija je trajna. Biće obrisana kolona i sve vrednosti u njoj.",
      onConfirm: async () => {
        setConfirm(null);
        await scoreSheetService.deleteColumn(colId);
        setSheet(prev => prev ? { ...prev, columns: prev.columns.filter(c => c.id !== colId) } : prev);
        showToast("Kolona je obrisana.", true);
      },
    });
  }, [showToast]);

  const handleEditCol = useCallback(async (colId: number, updates: { name: string; type: string; maxPoints: number | null; formula: string | null }) => {
    await scoreSheetService.updateColumn(colId, { name: updates.name, maxPoints: updates.maxPoints, formula: updates.formula });
    setSheet(prev => {
      if (!prev) return prev;
      const newColumns = prev.columns.map(c => c.id === colId ? { ...c, ...updates, type: updates.type as SheetColumn["type"] } : c);
      // Recompute formulas with updated column definition
      const rows = prev.rows.map(row => ({ ...row, computedCells: applyFormulas({ ...row.computedCells }, newColumns) }));
      return { ...prev, columns: newColumns, rows };
    });
    setEditingCol(null);
    showToast("Kolona je ažurirana.", true);
  }, [showToast]);

  const handleAddColumn = async (name: string, type: string, maxPoints: number | null, formula: string | null) => {
    if (!activeSheetId || !sheet) return;
    setShowAddCol(false);
    const res = await scoreSheetService.addColumn(activeSheetId, name, type, maxPoints, formula);
    const newCol = res.data;
    const newColumns = [...sheet.columns, newCol];
    const rows = sheet.rows.map(row => ({ ...row, computedCells: applyFormulas({ ...row.computedCells }, newColumns) }));
    setSheet(prev => prev ? { ...prev, columns: newColumns, rows } : prev);
  };

  const handleAddRow = async () => {
    if (!activeSheetId) return;
    const res = await scoreSheetService.addRow(activeSheetId);
    setSheet(prev => prev ? { ...prev, rows: [...prev.rows, { ...res.data, computedCells: {} }] } : prev);
  };

  const handleDeleteRow = (rowId: number) => {
    setConfirm({
      title: "Obriši red",
      message: "Biće obrisan red studenta i sve vrednosti u njemu.",
      onConfirm: async () => {
        setConfirm(null);
        await scoreSheetService.deleteRow(rowId);
        setSheet(prev => prev ? { ...prev, rows: prev.rows.filter(r => r.id !== rowId) } : prev);
      },
    });
  };

  const handleImportStudents = async () => {
    if (!activeSheetId) return;
    try {
      const res = await scoreSheetService.importStudents(activeSheetId);
      showToast(res.data.added === 0 ? "Svi studenti su već u tabeli." : `Uvezeno ${res.data.added} studenata.`, res.data.added > 0);
      loadSheet(activeSheetId);
    } catch { showToast("Greška pri uvozu studenata.", false); }
  };

  const handleCreateSheet = async (name: string, year: string) => {
    if (!subjectId) return;
    setShowNewSheet(false);
    const res = await scoreSheetService.create(subjectId, name, year);
    setSheets(prev => [res.data, ...prev]);
    setActiveSheetId(res.data.id);
  };

  const handleDeleteSheet = (id: number) => {
    setConfirm({
      title: "Obriši tabelu",
      message: "Biće obrisana cela tabela sa svim podacima. Ova akcija je trajna.",
      onConfirm: async () => {
        setConfirm(null);
        await scoreSheetService.delete(id);
        setSheets(prev => prev.filter(s => s.id !== id));
        if (activeSheetId === id) { setActiveSheetId(sheets.find(s => s.id !== id)?.id ?? null); setSheet(null); }
      },
    });
  };

  const handleColDrop = async (targetColId: number) => {
    if (!sheet || !dragColId || dragColId === targetColId) return;
    const cols = [...sheet.columns].sort((a, b) => a.position - b.position);
    const from = cols.findIndex(c => c.id === dragColId), to = cols.findIndex(c => c.id === targetColId);
    const reordered = [...cols]; const [moved] = reordered.splice(from, 1); reordered.splice(to, 0, moved);
    const withPos = reordered.map((c, i) => ({ ...c, position: i }));
    setSheet(prev => prev ? { ...prev, columns: withPos } : prev);
    await scoreSheetService.reorderColumns(sheet.id, withPos.map(c => c.id));
    setDragColId(null); setDragOverColId(null);
  };

  const handleUnhideAll = useCallback(async () => {
    if (!sheet) return;
    const hidden = sheet.columns.filter(c => c.isHidden);
    await Promise.all(hidden.map(c => scoreSheetService.updateColumn(c.id, { isHidden: false })));
    setSheet(prev => prev ? { ...prev, columns: prev.columns.map(c => ({ ...c, isHidden: false })) } : prev);
  }, [sheet]);

  // ── Excel export ─────────────────────────────────────────────────────────
  const handleExport = async () => {
    if (!sheet) return;
    const C = { primaryDark:"FF1E3A5F", primaryBg:"FF1D4ED8", primaryLight:"FFEFF6FF", primaryMid:"FFDBEAFE", formulaText:"FF1E40AF", hdrDark:"FF1E3A8A", hdrBorder:"FF3B82F6", white:"FFFFFFFF", gray50:"FFF9FAFB", gray100:"FFF3F4F6", gray600:"FF4B5563", gray700:"FF374151", emerald:"FF059669", red:"FFDC2626", border:"FFE5E7EB", borderDark:"FFD1D5DB" };
    const visCols = sheet.columns.filter(c => !c.isHidden);
    const numCols = visCols.filter(c => c.type !== "text");
    const ExcelJS = (await import("exceljs")).default;
    const wb = new ExcelJS.Workbook(); wb.creator = "Evidentiraj"; wb.created = new Date(); wb.modified = new Date();
    const ws = wb.addWorksheet(sheet.name.slice(0, 31), { views: [{ state: "frozen", xSplit: 3, ySplit: 2 }] });
    ws.columns = [{ width: 5 }, { width: 26 }, { width: 18 }, ...visCols.map(c => ({ width: Math.max(14, c.name.length + 4) }))];
    const totalCols = 3 + visCols.length;
    ws.addRow([`${sheet.name}  ·  ${sheet.academicYear}`]); ws.mergeCells(1, 1, 1, totalCols);
    const t = ws.getCell(1,1); t.font = { name:"Calibri", size:13, bold:true, color:{argb:C.white} }; t.fill = { type:"pattern", pattern:"solid", fgColor:{argb:C.primaryBg} }; t.alignment = { vertical:"middle", horizontal:"left", indent:1 }; ws.getRow(1).height = 28;
    const hRow = ws.addRow(["#","Student","Indeks",...visCols.map(c => c.maxPoints ? `${c.name}\n(max ${c.maxPoints})` : c.name)]); ws.getRow(2).height = 32;
    hRow.eachCell((cell, ci) => { cell.font={name:"Calibri",size:9,bold:true,color:{argb:C.white}}; cell.fill={type:"pattern",pattern:"solid",fgColor:{argb:C.hdrDark}}; cell.alignment={vertical:"middle",horizontal:ci<=1?"center":"left",wrapText:true}; cell.border={right:{style:"thin",color:{argb:C.hdrBorder}}}; });
    sheet.rows.forEach((r, ri) => {
      const isAlt = ri%2===1;
      const dRow = ws.addRow([ri+1, r.studentName??"", r.indexNumber??"", ...visCols.map(c => { const v=r.computedCells[c.id]; const n=numVal(v); return n!==null?n:(v??""); })]);
      ws.getRow(ri+3).height = 20;
      dRow.eachCell({ includeEmpty:true }, (cell, ci) => {
        const col=visCols[ci-4]; const isFx=col?.type==="formula";
        cell.font={name:"Calibri",size:10,color:{argb:isFx?C.formulaText:C.gray700},bold:isFx};
        cell.fill={type:"pattern",pattern:"solid",fgColor:{argb:isFx?C.primaryMid:isAlt?C.primaryLight:C.white}};
        cell.alignment={vertical:"middle",horizontal:ci<=1?"center":(typeof cell.value==="number"?"right":"left")};
        cell.border={bottom:{style:"hair",color:{argb:C.border}},right:{style:"hair",color:{argb:C.border}}};
        if (col?.maxPoints && typeof cell.value==="number") { const pct=cell.value/col.maxPoints; if(pct===0) cell.font={...cell.font,color:{argb:C.red}}; else if(pct>=1) cell.font={...cell.font,color:{argb:C.emerald},bold:true}; }
      });
    });
    if (sheet.rows.length > 0) {
      ws.addRow([]);
      const sRow = ws.addRow(["","Σ / ⌀","",...visCols.map(c => { if(c.type==="text") return ""; const vals=sheet.rows.map(r=>numVal(r.computedCells[c.id])).filter((v):v is number=>v!==null); if(!vals.length) return ""; const s=vals.reduce((a,b)=>a+b,0); return parseFloat((c.type==="formula"?s/vals.length:s).toFixed(2)); })]);
      sRow.eachCell({includeEmpty:true}, cell => { cell.font={name:"Calibri",size:10,bold:true,color:{argb:C.primaryDark}}; cell.fill={type:"pattern",pattern:"solid",fgColor:{argb:C.primaryLight}}; cell.border={top:{style:"medium",color:{argb:C.primaryBg}}}; if(typeof cell.value==="number") cell.alignment={horizontal:"right"}; });
      ws.getRow(ws.lastRow!.number).height = 22;
    }
    if (numCols.length > 0) {
      ws.addRow([]);
      const stRow = ws.addRow(["STATISTIKA PO KOLONI"]); ws.mergeCells(stRow.number,1,stRow.number,totalCols);
      stRow.getCell(1).font={name:"Calibri",size:10,bold:true,color:{argb:C.white}}; stRow.getCell(1).fill={type:"pattern",pattern:"solid",fgColor:{argb:C.gray600}}; stRow.getCell(1).alignment={indent:1,vertical:"middle"}; ws.getRow(stRow.number).height=20;
      const shRow = ws.addRow(["Metrika","","",...visCols.map(c=>c.type!=="text"?c.name:"")]);
      shRow.eachCell({includeEmpty:true}, cell => { if(cell.value){cell.font={name:"Calibri",size:9,bold:true,color:{argb:C.gray600}};cell.fill={type:"pattern",pattern:"solid",fgColor:{argb:C.gray100}};cell.border={bottom:{style:"thin",color:{argb:C.borderDark}}};cell.alignment={horizontal:"right"};} });
      const metrics: [string, (v: number[], c: SheetColumn) => number | string][] = [["Prosek",(v)=>parseFloat((v.reduce((a,b)=>a+b,0)/v.length).toFixed(2))],["Maksimum",(v)=>Math.max(...v)],["Minimum",(v)=>Math.min(...v)],["Suma",(v)=>parseFloat(v.reduce((a,b)=>a+b,0).toFixed(2))],["Prošlo ≥50%",(v,c)=>c.maxPoints?`${v.filter(x=>x>=c.maxPoints!*0.5).length}/${v.length}`:"N/A"]];
      metrics.forEach(([label,fn]) => {
        const mData:(string|number)[]=[label,"",...["","",...visCols.map(c=>{if(c.type==="text")return"";const vals=sheet.rows.map(r=>numVal(r.computedCells[c.id])).filter((v):v is number=>v!==null);return vals.length?fn(vals,c):"—";})]];
        const mRow=ws.addRow(mData); mRow.eachCell({includeEmpty:true},(cell,ci)=>{cell.font={name:"Calibri",size:9,color:{argb:ci===1?C.gray600:C.gray700},italic:ci===1,bold:ci>3};cell.fill={type:"pattern",pattern:"solid",fgColor:{argb:C.gray50}};cell.border={bottom:{style:"hair",color:{argb:C.border}}};if(typeof cell.value==="number")cell.alignment={horizontal:"right"};});
      });
    }
    const buf=await wb.xlsx.writeBuffer(); const blob=new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}); const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download=`${sheet.name}_${sheet.academicYear}.xlsx`; a.click(); URL.revokeObjectURL(url);
    showToast("Excel fajl je preuzet.", true);
  };

  const visibleCols = sheet?.columns.filter(c => !c.isHidden) ?? [];
  const hiddenCount = (sheet?.columns.length ?? 0) - visibleCols.length;

  return (
    <Layout wide>
      {toast && <Toast message={toast.message} ok={toast.ok} />}
      {confirm && <ConfirmDialog title={confirm.title} message={confirm.message} onConfirm={confirm.onConfirm} onCancel={() => setConfirm(null)} />}
      <div className="space-y-5">
        {showNewSheet && <NewSheetModal onClose={() => setShowNewSheet(false)} onCreate={handleCreateSheet} />}
        {showAddCol   && sheet && <AddColumnModal sheetColumns={sheet.columns} onClose={() => setShowAddCol(false)} onAdd={handleAddColumn} />}
        {editingCol   && sheet && <EditColumnModal col={editingCol} sheetColumns={sheet.columns} onClose={() => setEditingCol(null)} onSave={handleEditCol} />}
        {showTransfer && sheet && <TransferWizard sheet={sheet} allSheets={sheets} onClose={() => setShowTransfer(false)} onDone={() => activeSheetId && loadSheet(activeSheetId)} />}

        <PageHeader
          title="Tabele poena"
          subtitle="Spreadsheet editor za evidenciju i analizu poena"
          action={
            <div className="flex items-center gap-2 flex-wrap">
              {sheet && (
                <>
                  <button onClick={handleExport} className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition-all active:scale-95">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    Excel
                  </button>
                  <button onClick={() => setShowTransfer(true)} className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg border border-amber-200 transition-all active:scale-95">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>
                    Prenos poena
                  </button>
                </>
              )}
              <SubjectSelector value={subjectId} onChange={setSubjectId} role="assistant" className="sm:w-64" />
            </div>
          }
        />

        {!subjectId && (
          <div className="text-center text-gray-400 py-16 card">
            <svg className="mx-auto mb-3 opacity-30" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
            Odaberite predmet da vidite tabele poena
          </div>
        )}

        {subjectId && (
          <>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {loading ? <Spinner size={16} /> : (
                <>
                  {sheets.map(s => (
                    <div key={s.id} className={`group flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap cursor-pointer transition-all border ${activeSheetId === s.id ? "bg-white border-gray-200 text-gray-900 shadow-sm" : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-100"}`} onClick={() => setActiveSheetId(s.id)}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
                      {s.name}<span className="text-[10px] text-gray-400">{s.academicYear}</span>
                      <button onClick={e => { e.stopPropagation(); handleDeleteSheet(s.id); }} className="hidden group-hover:flex w-4 h-4 items-center justify-center rounded text-gray-400 hover:text-red-500 hover:bg-red-50">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                      </button>
                    </div>
                  ))}
                  <button onClick={() => setShowNewSheet(true)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm text-gray-400 hover:text-primary-700 hover:bg-primary-50 border border-dashed border-gray-200 hover:border-primary-300 transition-all whitespace-nowrap">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                    Nova tabela
                  </button>
                </>
              )}
            </div>

            {loadingSheet && <div className="text-center py-12"><Spinner className="mx-auto mb-2" /><p className="text-xs text-gray-400">Učitavanje tabele...</p></div>}

            {!loadingSheet && sheet && (
              <>
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
                    {(["grid","stats"] as const).map(t => (
                      <button key={t} onClick={() => setActiveTab(t)} className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${activeTab === t ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
                        {t === "grid" ? "Tabela" : "Statistike"}
                      </button>
                    ))}
                  </div>
                  {activeTab === "grid" && (
                    <div className="flex items-center gap-2 flex-wrap">
                      {savingCell && <span className="text-xs text-gray-400 flex items-center gap-1"><Spinner size={12} />Čuvanje...</span>}
                      {hiddenCount > 0 && (
                        <button onClick={handleUnhideAll} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg border border-amber-200 transition-all">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                          Prikaži sve ({hiddenCount})
                        </button>
                      )}
                      <button onClick={handleImportStudents} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg border border-sky-200 transition-all">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>
                        Uvezi studente
                      </button>
                      <button onClick={handleAddRow} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 transition-all">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                        Red
                      </button>
                      <button onClick={() => setShowAddCol(true)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-lg border border-primary-200 transition-all">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                        Kolona
                      </button>
                    </div>
                  )}
                </div>

                {activeTab === "grid" && (
                  <div className="card p-0 overflow-hidden" style={{ animation: "var(--animate-fade-in-up)" }}>
                    {sheet.rows.length === 0 && sheet.columns.length === 0 ? (
                      <div className="text-center text-gray-400 py-12">
                        <svg className="mx-auto mb-3 opacity-30" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
                        <p className="text-sm mb-1">Prazna tabela</p><p className="text-xs">Dodaj kolone i studente da počneš</p>
                      </div>
                    ) : (
                      <div className="overflow-auto">
                        <table className="w-full text-sm border-collapse" style={{ minWidth: Math.max(600, 200 + visibleCols.length * 140) }}>
                          <thead>
                            <tr>
                              <th className="border-b border-r border-gray-200 bg-gray-50 px-3 py-2 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider w-8">#</th>
                              <th className="border-b border-r border-gray-200 bg-gray-50 px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider" style={{ minWidth: 160 }}>Student</th>
                              <th className="border-b border-r border-gray-200 bg-gray-50 px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider" style={{ minWidth: 100 }}>Indeks</th>
                              {visibleCols.map(col => (
                                <ColHeader key={col.id} col={col}
                                  onRename={handleRenameCol} onDelete={handleDeleteCol}
                                  onToggleHide={handleToggleHide} onEdit={setEditingCol}
                                  dragging={dragOverColId === col.id}
                                  onDragStart={() => setDragColId(col.id)}
                                  onDragOver={e => { e.preventDefault(); setDragOverColId(col.id); }}
                                  onDrop={() => handleColDrop(col.id)}
                                />
                              ))}
                              <th className="border-b border-gray-200 bg-gray-50 w-8" />
                            </tr>
                          </thead>
                          <tbody>
                            {sheet.rows.map((row, ri) => (
                              <tr key={row.id} className="group hover:bg-gray-50/60 transition-colors" style={{ animation: "var(--animate-slide-in-right)", animationDelay: `${ri * 15}ms` }}>
                                <td className="border-b border-r border-gray-100 px-3 py-2 text-xs text-gray-400">{ri + 1}</td>
                                <td className="border-b border-r border-gray-100 px-3 py-2">
                                  <div className="flex items-center gap-1.5">
                                    {row.transferredFromYear && <span title={`Poeni preneti iz ${row.transferredFromYear}`} className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />}
                                    <span className="text-xs font-medium text-gray-800 truncate">{row.studentName || <span className="text-gray-300 italic">—</span>}</span>
                                  </div>
                                </td>
                                <td className="border-b border-r border-gray-100 px-3 py-2 text-xs text-gray-500 font-mono">{row.indexNumber || <span className="text-gray-300">—</span>}</td>
                                {visibleCols.map(col => (
                                  <Cell key={col.id} rowId={row.id} colId={col.id}
                                    value={row.computedCells[col.id] ?? ""}
                                    isFormula={col.type === "formula"} isText={col.type === "text"}
                                    onSave={handleCellSave}
                                  />
                                ))}
                                <td className="border-b border-gray-100 px-2 py-2">
                                  <button onClick={() => handleDeleteRow(row.id)} className="opacity-0 group-hover:opacity-100 w-5 h-5 flex items-center justify-center rounded text-gray-300 hover:text-red-500 hover:bg-red-50 transition-all">
                                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    <div className="px-4 py-2 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
                      <span>{sheet.rows.length} redova · {visibleCols.length} kolona{hiddenCount > 0 ? ` (${hiddenCount} skriveno)` : ""}</span>
                      <span>Dupli klik na ćeliju da izmeniš</span>
                    </div>
                  </div>
                )}

                {activeTab === "stats" && <div style={{ animation: "var(--animate-fade-in-up)" }}><StatsPanel sheet={sheet} /></div>}
              </>
            )}

            {!loadingSheet && !sheet && !loading && sheets.length === 0 && (
              <div className="text-center text-gray-400 py-12 card">
                <svg className="mx-auto mb-3 opacity-30" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>
                <p className="text-sm mb-3">Nema tabela za ovaj predmet</p>
                <button onClick={() => setShowNewSheet(true)} className="btn-primary px-4 py-2 text-sm">Kreiraj prvu tabelu</button>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}