import { useState, useEffect, useCallback, useRef } from "react";
import { useToast } from "../../hooks/useToast";
import { Toast } from "../../components/ui/Toast";
import Layout from "../../components/Layout";
import { SubjectSelector } from "../../components/ui/SubjectSelector";
import { PageHeader } from "../../components/shared/PageHeader";
import { Button } from "../../components/ui/Button";
import * as Icon from "../../components/icons";
import { scoreSheetService, type SheetFull, type SheetColumn, type SheetSummary } from "../../services/scoreSheetService";
import { applyFormulas, exportScoreSheetPdf } from "../../helpers/scoreSheetHelpers";
import { StatsPanel } from "../../components/scoresheet/StatsPanel";
import { SheetGrid } from "../../components/scoresheet/SheetGrid";
import { AddColumnModal, EditColumnModal } from "../../components/scoresheet/ColumnModals";
import { ConfirmDialog, NewSheetModal, TransferWizard } from "../../components/scoresheet/SheetModals";
import { Skeleton, SkeletonTable } from "../../components/ui/Skeleton";

const PDF_API   = import.meta.env.VITE_PDF_API_URL   ?? "https://evident-pdf-api.vercel.app";
const EXCEL_API = import.meta.env.VITE_EXCEL_API_URL ?? "https://evident-excel-api.vercel.app";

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
  const [confirm, setConfirm]             = useState<{ title: string; message: string; onConfirm: () => void } | null>(null);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const { toast, showToast } = useToast();

  const loadSheets = useCallback(async (id: number) => {
    setLoading(true);
    try { const res = await scoreSheetService.list(id); setSheets(res.data); if (res.data.length > 0 && !activeSheetId) setActiveSheetId(res.data[0].id); }
    finally { setLoading(false); }
  }, [activeSheetId]);

  const loadSheet = useCallback(async (id: number) => {
    setLoadingSheet(true);
    try { const res = await scoreSheetService.get(id); const rows = res.data.rows.map(row => ({ ...row, computedCells: applyFormulas({ ...row.computedCells }, res.data.columns) })); setSheet({ ...res.data, rows }); }
    finally { setLoadingSheet(false); }
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (subjectId) { setActiveSheetId(null); setSheet(null); loadSheets(subjectId); } }, [subjectId]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (activeSheetId) loadSheet(activeSheetId); }, [activeSheetId]);

  const handleCellSave = useCallback((rowId: number, colId: number, value: string) => {
    setSheet(prev => { if (!prev) return prev; return { ...prev, rows: prev.rows.map(r => r.id !== rowId ? r : { ...r, computedCells: applyFormulas({ ...r.computedCells, [colId]: value }, prev.columns) }) }; });
    saveQueue.current = saveQueue.current.then(async () => { setSavingCell(true); try { await scoreSheetService.setCell(rowId, colId, value); } finally { setSavingCell(false); } });
  }, []);

  const handleRenameCol  = useCallback(async (id: number, name: string) => { await scoreSheetService.updateColumn(id, { name }); setSheet(p => p ? { ...p, columns: p.columns.map(c => c.id === id ? { ...c, name } : c) } : p); }, []);
  const handleToggleHide = useCallback(async (id: number, isHidden: boolean) => { await scoreSheetService.updateColumn(id, { isHidden }); setSheet(p => p ? { ...p, columns: p.columns.map(c => c.id === id ? { ...c, isHidden } : c) } : p); }, []);
  const handleDeleteCol  = useCallback((id: number) => { setConfirm({ title: "Obriši kolonu", message: "Ova akcija je trajna.", onConfirm: async () => { setConfirm(null); await scoreSheetService.deleteColumn(id); setSheet(p => p ? { ...p, columns: p.columns.filter(c => c.id !== id) } : p); showToast("Kolona obrisana.", true); } }); }, [showToast]);
  const handleDeleteRow  = useCallback((id: number) => { setConfirm({ title: "Obriši red", message: "Biće obrisan red i sve vrednosti.", onConfirm: async () => { setConfirm(null); await scoreSheetService.deleteRow(id); setSheet(p => p ? { ...p, rows: p.rows.filter(r => r.id !== id) } : p); } }); }, []);

  const handleEditCol = useCallback(async (colId: number, updates: { name: string; type: string; maxPoints: number | null; formula: string | null }) => {
    await scoreSheetService.updateColumn(colId, { name: updates.name, maxPoints: updates.maxPoints, formula: updates.formula });
    setSheet(prev => { if (!prev) return prev; const cols = prev.columns.map(c => c.id === colId ? { ...c, ...updates, type: updates.type as SheetColumn["type"] } : c); return { ...prev, columns: cols, rows: prev.rows.map(r => ({ ...r, computedCells: applyFormulas({ ...r.computedCells }, cols) })) }; });
    setEditingCol(null); showToast("Kolona ažurirana.", true);
  }, [showToast]);

  const handleAddColumn = async (name: string, type: string, maxPoints: number | null, formula: string | null) => {
    if (!activeSheetId || !sheet) return;
    setShowAddCol(false);
    const res = await scoreSheetService.addColumn(activeSheetId, name, type, maxPoints, formula);
    const cols = [...sheet.columns, res.data];
    setSheet(p => p ? { ...p, columns: cols, rows: p.rows.map(r => ({ ...r, computedCells: applyFormulas({ ...r.computedCells }, cols) })) } : p);
  };

  const handleColDrop = async (targetId: number) => {
    if (!sheet || !dragColId || dragColId === targetId) return;
    const cols = [...sheet.columns].sort((a, b) => a.position - b.position);
    const from = cols.findIndex(c => c.id === dragColId), to = cols.findIndex(c => c.id === targetId);
    const reordered = [...cols]; const [m] = reordered.splice(from, 1); reordered.splice(to, 0, m);
    const withPos = reordered.map((c, i) => ({ ...c, position: i }));
    setSheet(p => p ? { ...p, columns: withPos } : p);
    await scoreSheetService.reorderColumns(sheet.id, withPos.map(c => c.id));
    setDragColId(null); setDragOverColId(null);
  };

  const handleExcelExport = async () => {
    if (!sheet) return;
    try {
      const r = await fetch(`${EXCEL_API}/api/excel/score-sheet`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sheetName: sheet.name, subjectName: sheet.name, academicYear: sheet.academicYear, columns: sheet.columns.filter(c => !c.isHidden).map(c => ({ id: c.id, name: c.name, type: c.type, maxPoints: c.maxPoints, isHidden: c.isHidden })), rows: sheet.rows.map(r => ({ studentName: r.studentName, indexNumber: r.indexNumber, computedCells: r.computedCells })) }) });
      if (!r.ok) throw new Error();
      const url = URL.createObjectURL(await r.blob()); const a = document.createElement("a"); a.href = url; a.download = `${sheet.name}_${sheet.academicYear}.xlsx`; a.click(); URL.revokeObjectURL(url);
      showToast("Excel fajl je preuzet.", true);
    } catch { showToast("Greška pri izvozu u Excel! Proverite vezu sa Evident-API servisom.", false); }
  };

  const visibleCols = sheet?.columns.filter(c => !c.isHidden) ?? [];
  const hiddenCount = (sheet?.columns.length ?? 0) - visibleCols.length;

  return (
    <Layout wide>
      {toast && <Toast message={toast.message} ok={toast.ok} />}
      {confirm && <ConfirmDialog title={confirm.title} message={confirm.message} onConfirm={confirm.onConfirm} onCancel={() => setConfirm(null)} />}
      {showNewSheet && <NewSheetModal onClose={() => setShowNewSheet(false)} onCreate={async (name, year) => { if (!subjectId) return; setShowNewSheet(false); const res = await scoreSheetService.create(subjectId, name, year); setSheets(p => [res.data, ...p]); setActiveSheetId(res.data.id); }} />}
      {showAddCol  && sheet && <AddColumnModal sheetColumns={sheet.columns} onClose={() => setShowAddCol(false)} onAdd={handleAddColumn} />}
      {editingCol  && sheet && <EditColumnModal col={editingCol} sheetColumns={sheet.columns} onClose={() => setEditingCol(null)} onSave={handleEditCol} />}
      {showTransfer && sheet && <TransferWizard sheet={sheet} allSheets={sheets} onClose={() => setShowTransfer(false)} onDone={() => activeSheetId && loadSheet(activeSheetId)} />}

      <div className="space-y-5">
        <PageHeader title="Tabele poena" subtitle="Spreadsheet editor za evidenciju i analizu poena"
          action={<div className="flex items-center gap-2 flex-wrap">
            {sheet && (<>
              <button onClick={handleExcelExport} className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition-all active:scale-95"><Icon.Download size={14} />Izvoz u Excel</button>
              <button onClick={async () => { if (!sheet) return; try { await exportScoreSheetPdf(sheet, PDF_API); showToast("PDF preuzet.", true); } catch { showToast("Greška pri izvozu u PDF! Proverite vezu sa Evident-API servisom.", false); } }} className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg border border-red-200 transition-all active:scale-95"><Icon.FileText size={14} />Izvoz u PDF</button>
              <button onClick={() => setShowTransfer(true)} className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg border border-amber-200 transition-all active:scale-95"><Icon.Repeat size={14} />Prenos poena</button>
            </>)}
            <SubjectSelector value={subjectId} onChange={setSubjectId} role="assistant" className="sm:w-64" />
          </div>}
        />

        {!subjectId && <div className="text-center text-gray-400 py-16 card"><Icon.Table size={40} className="mx-auto mb-3 opacity-30" />Odaberite predmet da vidite tabele poena</div>}

        {subjectId && <>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {loading ? (
              <div className="flex gap-2">
                {[0, 1, 2].map(i => <Skeleton key={i} className="h-8 w-24 rounded-lg" />)}
              </div>
            ) : <>
              {sheets.map(s => (
                <div key={s.id} className={`group flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap cursor-pointer transition-all border ${activeSheetId === s.id ? "bg-white border-gray-200 text-gray-900 shadow-sm" : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-100"}`} onClick={() => setActiveSheetId(s.id)}>
                  <Icon.Table size={13} />{s.name}<span className="text-[10px] text-gray-400">{s.academicYear}</span>
                  <button onClick={e => { e.stopPropagation(); setConfirm({ title: "Obriši tabelu", message: "Biće obrisana cela tabela. Ova akcija je trajna.", onConfirm: async () => { setConfirm(null); await scoreSheetService.delete(s.id); setSheets(p => p.filter(x => x.id !== s.id)); if (activeSheetId === s.id) { setActiveSheetId(sheets.find(x => x.id !== s.id)?.id ?? null); setSheet(null); } } }); }} className="hidden group-hover:flex w-4 h-4 items-center justify-center rounded text-gray-400 hover:text-red-500 hover:bg-red-50"><Icon.X size={10} /></button>
                </div>
              ))}
              <button onClick={() => setShowNewSheet(true)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm text-gray-400 hover:text-primary-700 hover:bg-primary-50 border border-dashed border-gray-200 hover:border-primary-300 transition-all whitespace-nowrap"><Icon.Plus size={13} />Nova tabela</button>
            </>}
          </div>

          {loadingSheet && <SkeletonTable rows={7} cols={5} />}

          {!loadingSheet && sheet && <>
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
                {(["grid","stats"] as const).map(t => (
                  <button key={t} onClick={() => setActiveTab(t)} className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${activeTab === t ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
                    {t === "grid" ? "Tabela" : "Statistike"}
                  </button>
                ))}
              </div>
            </div>

            {activeTab === "grid" && (
              <SheetGrid
                sheet={sheet} visibleCols={visibleCols} hiddenCount={hiddenCount} savingCell={savingCell}
                dragOverColId={dragOverColId}
                onCellSave={handleCellSave} onRenameCol={handleRenameCol} onDeleteCol={handleDeleteCol}
                onToggleHide={handleToggleHide} onEditCol={setEditingCol}
                onDragStart={setDragColId}
                onDragOver={(e, id) => { e.preventDefault(); setDragOverColId(id); }}
                onDrop={handleColDrop} onDeleteRow={handleDeleteRow}
                onUnhideAll={async () => { if (!sheet) return; await Promise.all(sheet.columns.filter(c => c.isHidden).map(c => scoreSheetService.updateColumn(c.id, { isHidden: false }))); setSheet(p => p ? { ...p, columns: p.columns.map(c => ({ ...c, isHidden: false })) } : p); }}
                onImportStudents={async () => { if (!activeSheetId) return; try { const res = await scoreSheetService.importStudents(activeSheetId); showToast(res.data.added === 0 ? "Svi studenti su već u tabeli." : `Uvezeno ${res.data.added} studenata.`, res.data.added > 0); loadSheet(activeSheetId); } catch { showToast("Greška pri uvozu studenata.", false); } }}
                onAddRow={async () => { if (!activeSheetId) return; const res = await scoreSheetService.addRow(activeSheetId); setSheet(p => p ? { ...p, rows: [...p.rows, { ...res.data, computedCells: {} }] } : p); }}
                onAddCol={() => setShowAddCol(true)}
              />
            )}
            {activeTab === "stats" && <div style={{ animation: "var(--animate-fade-in-up)" }}><StatsPanel sheet={sheet} /></div>}
          </>}

          {!loadingSheet && !sheet && !loading && sheets.length === 0 && (
            <div className="text-center text-gray-400 py-12 card">
              <Icon.Table size={36} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm mb-3">Nema tabela za ovaj predmet</p>
              <Button variant="primary" onClick={() => setShowNewSheet(true)} icon={<Icon.Plus size={14} />}>Kreiraj prvu tabelu</Button>
            </div>
          )}
        </>}
      </div>
    </Layout>
  );
}
