import { useState, useCallback, useRef, useMemo, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSheets, useSheet, qk } from "../../hooks/useQueries";
import { useToast } from "../../hooks/useToast";
import { Toast } from "../../components/ui/Toast";
import Layout from "../../components/Layout";
import { SubjectSelector } from "../../components/ui/SubjectSelector";
import { PageHeader } from "../../components/shared/PageHeader";
import { Button } from "../../components/ui/Button";
import { applyFormulas, exportScoreSheetPdf } from "../../helpers/scoreSheetHelpers";
import { StatsPanel } from "../../components/scoresheet/StatsPanel";
import { SheetGrid } from "../../components/scoresheet/SheetGrid";
import { ConfirmDialog, NewSheetModal, TransferWizard } from "../../components/scoresheet/SheetModals";
import { Skeleton, SkeletonTable } from "../../components/ui/Skeleton";
import { SheetFull } from "../../models/sheet/SheetFull";
import { SheetSummary } from "../../models/sheet/SheetSummary";
import { scoreSheetService } from "../../services/scoreSheetService";
import { Column } from "../../models/sheet/Column";
import { Table, Download, Repeat, X, Plus, BarChart } from "../../components/icons";
import { AddColumnModal } from "../../components/scoresheet/columns/modals/AddColumnModal";
import { EditColumnModal } from "../../components/scoresheet/columns/modals/EditColumnModal";

const PDF_API   = import.meta.env.VITE_PDF_API_URL   ?? "https://evident-pdf-api.vercel.app";
const EXCEL_API = import.meta.env.VITE_EXCEL_API_URL ?? "https://evident-excel-api.vercel.app";

export default function ScoreSheetsPage() {
  const qc = useQueryClient();

  const [subjectId, setSubjectId]         = useState<number | null>(null);
  const [activeSheetId, setActiveSheetId] = useState<number | null>(null);
  const [activeTab, setActiveTab]         = useState<"grid" | "stats">("grid");
  const [showNewSheet, setShowNewSheet]   = useState(false);
  const [showAddCol, setShowAddCol]       = useState(false);
  const [showTransfer, setShowTransfer]   = useState(false);
  const [editingCol, setEditingCol]       = useState<Column | null>(null);
  const [savingCell, setSavingCell]       = useState(false);
  const [dragColId, setDragColId]         = useState<number | null>(null);
  const [dragOverColId, setDragOverColId] = useState<number | null>(null);
  const [confirm, setConfirm]             = useState<{ title: string; message: string; onConfirm: () => void } | null>(null);
  const [exportingPdf, setExportingPdf]   = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [searchQuery, setSearchQuery]     = useState("");
  const [sortConfig, setSortConfig]       = useState<{ colId: number | "studentName" | "indexNumber"; dir: "asc" | "desc" }>({ colId: "indexNumber", dir: "asc" });
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const { toast, showToast } = useToast();

  // ── React Query fetches ────────────────────────────────────────────────────
  const { data: sheets = [], isLoading: loadingSheets } = useSheets(subjectId);
  const { data: rawSheet, isLoading: loadingSheet }     = useSheet(activeSheetId);

  // Apply formula pass on top of raw server data
  const sheet = useMemo<SheetFull | null>(() => {
    if (!rawSheet) return null;
    return {
      ...rawSheet,
      rows: rawSheet.rows.map((row) => ({
        ...row,
        computedCells: applyFormulas({ ...row.computedCells }, rawSheet.columns),
      })),
    };
  }, [rawSheet]);

  // Auto-select first sheet when subject changes
  useEffect(() => {
    if (sheets.length > 0 && !activeSheetId) {
      setActiveSheetId(sheets[0].id);
    }
  }, [sheets, activeSheetId]);

  // Reset search/sort when active sheet changes
  useEffect(() => {
    setSearchQuery("");
    setSortConfig({ colId: "indexNumber", dir: "asc" });
  }, [activeSheetId]);

  // Reset sheet selection when subject changes
  const handleSubjectChange = (id: number | null) => {
    setSubjectId(id);
    setActiveSheetId(null);
  };

  // ── Memoized computed values ───────────────────────────────────────────────
  const visibleCols = useMemo(() => sheet?.columns.filter((c) => !c.isHidden) ?? [], [sheet?.columns]);
  const hiddenCount = useMemo(() => (sheet?.columns.length ?? 0) - visibleCols.length, [sheet?.columns?.length, visibleCols.length]);

  const processedRows = useMemo(() => {
    if (!sheet) return [];
    let rows = [...sheet.rows];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      rows = rows.filter((r) =>
        r.studentName?.toLowerCase().includes(q) ||
        r.indexNumber?.toLowerCase().includes(q) ||
        visibleCols.some((c) => (r.computedCells[c.id] ?? "").toString().toLowerCase().includes(q)),
      );
    }
    rows.sort((a, b) => {
      let aVal: string | number = "";
      let bVal: string | number = "";
      if (sortConfig.colId === "studentName") {
        aVal = a.studentName ?? ""; bVal = b.studentName ?? "";
      } else if (sortConfig.colId === "indexNumber") {
        const parse = (idx: string | null | undefined) => {
          const m = (idx ?? "").match(/(\d+)\/(\d+)/);
          return m ? { num: parseInt(m[1]), year: parseInt(m[2]) } : { num: 0, year: 0 };
        };
        const ap = parse(a.indexNumber); const bp = parse(b.indexNumber);
        const nc = ap.num - bp.num;
        if (nc !== 0) return sortConfig.dir === "asc" ? nc : -nc;
        const yc = ap.year - bp.year;
        return sortConfig.dir === "asc" ? yc : -yc;
      } else {
        aVal = a.computedCells[sortConfig.colId] ?? "";
        bVal = b.computedCells[sortConfig.colId] ?? "";
      }
      const an = parseFloat(String(aVal)); const bn = parseFloat(String(bVal));
      const cmp = !isNaN(an) && !isNaN(bn) ? an - bn : String(aVal).localeCompare(String(bVal), "sr");
      return sortConfig.dir === "asc" ? cmp : -cmp;
    });
    return rows;
  }, [sheet, searchQuery, sortConfig, visibleCols]);

  // ── Optimistic cell save ───────────────────────────────────────────────────
  const handleCellSave = useCallback((rowId: number, colId: number, value: string) => {
    // Optimistically update the cached sheet
    qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        rows: prev.rows.map((r) =>
          r.id !== rowId ? r : {
            ...r,
            computedCells: applyFormulas({ ...r.computedCells, [colId]: value }, prev.columns),
          },
        ),
      };
    });
    // Queue the API call
    saveQueue.current = saveQueue.current.then(async () => {
      setSavingCell(true);
      try { await scoreSheetService.setCell(rowId, colId, value); }
      finally { setSavingCell(false); }
    });
  }, [qc, activeSheetId]);

  // ── Column operations ──────────────────────────────────────────────────────
  const handleRenameCol = useCallback(async (id: number, name: string) => {
    await scoreSheetService.updateColumn(id, { name });
    qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
      p ? { ...p, columns: p.columns.map((c) => c.id === id ? { ...c, name } : c) } : p,
    );
  }, [qc, activeSheetId]);

  const handleToggleHide = useCallback(async (id: number, isHidden: boolean) => {
    await scoreSheetService.updateColumn(id, { isHidden });
    qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
      p ? { ...p, columns: p.columns.map((c) => c.id === id ? { ...c, isHidden } : c) } : p,
    );
  }, [qc, activeSheetId]);

  const handleDeleteCol = useCallback((id: number) => {
    setConfirm({
      title: "Obriši kolonu", message: "Ova akcija je trajna.",
      onConfirm: async () => {
        setConfirm(null);
        await scoreSheetService.deleteColumn(id);
        qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
          p ? { ...p, columns: p.columns.filter((c) => c.id !== id) } : p,
        );
        showToast("Kolona obrisana.", true);
      },
    });
  }, [qc, activeSheetId, showToast]);

  const handleDeleteRow = useCallback((id: number) => {
    setConfirm({
      title: "Obriši red", message: "Biće obrisan red i sve vrednosti.",
      onConfirm: async () => {
        setConfirm(null);
        await scoreSheetService.deleteRow(id);
        qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
          p ? { ...p, rows: p.rows.filter((r) => r.id !== id) } : p,
        );
      },
    });
  }, [qc, activeSheetId]);

  const handleEditCol = useCallback(async (
    colId: number,
    updates: { name: string; type: string; maxPoints: number | null; formula: string | null },
  ) => {
    await scoreSheetService.updateColumn(colId, { name: updates.name, maxPoints: updates.maxPoints, formula: updates.formula });
    qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (prev) => {
      if (!prev) return prev;
      const cols = prev.columns.map((c) => c.id === colId ? { ...c, ...updates, type: updates.type as Column["type"] } : c);
      return { ...prev, columns: cols, rows: prev.rows.map((r) => ({ ...r, computedCells: applyFormulas({ ...r.computedCells }, cols) })) };
    });
    setEditingCol(null);
    showToast("Kolona ažurirana.", true);
  }, [qc, activeSheetId, showToast]);

  const handleAddColumn = useCallback(async (name: string, type: string, maxPoints: number | null, formula: string | null) => {
    if (!activeSheetId) return;
    setShowAddCol(false);
    const res = await scoreSheetService.addColumn(activeSheetId, name, type, maxPoints, formula);
    qc.setQueryData<SheetFull>(qk.sheet(activeSheetId), (prev) => {
      if (!prev) return prev;
      const cols = [...prev.columns, res.data];
      return { ...prev, columns: cols, rows: prev.rows.map((r) => ({ ...r, computedCells: applyFormulas({ ...r.computedCells }, cols) })) };
    });
  }, [qc, activeSheetId]);

  // ── Drag & drop ────────────────────────────────────────────────────────────
  const handleColDrop = useCallback(async (targetId: number) => {
    if (!sheet || !dragColId || dragColId === targetId) return;
    const cols = [...sheet.columns].sort((a, b) => a.position - b.position);
    const from = cols.findIndex((c) => c.id === dragColId);
    const to   = cols.findIndex((c) => c.id === targetId);
    const reordered = [...cols];
    const [m] = reordered.splice(from, 1);
    reordered.splice(to, 0, m);
    const withPos = reordered.map((c, i) => ({ ...c, position: i }));
    qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) => p ? { ...p, columns: withPos } : p);
    await scoreSheetService.reorderColumns(sheet.id, withPos.map((c) => c.id));
    setDragColId(null); setDragOverColId(null);
  }, [qc, sheet, dragColId, activeSheetId]);

  // ── Other handlers ─────────────────────────────────────────────────────────
  const handleUnhideAll = useCallback(async () => {
    if (!sheet) return;
    await Promise.all(sheet.columns.filter((c) => c.isHidden).map((c) => scoreSheetService.updateColumn(c.id, { isHidden: false })));
    qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
      p ? { ...p, columns: p.columns.map((c) => ({ ...c, isHidden: false })) } : p,
    );
  }, [qc, sheet, activeSheetId]);

  const handleImportStudents = useCallback(async () => {
    if (!activeSheetId) return;
    try {
      const res = await scoreSheetService.importStudents(activeSheetId);
      showToast(res.data.added === 0 ? "Svi studenti su već u tabeli." : `Uvezeno ${res.data.added} studenata.`, res.data.added > 0);
      qc.invalidateQueries({ queryKey: qk.sheet(activeSheetId) });
    } catch { showToast("Greška pri uvozu studenata.", false); }
  }, [qc, activeSheetId, showToast]);

  const handleAddRow = useCallback(async () => {
    if (!activeSheetId) return;
    const res = await scoreSheetService.addRow(activeSheetId);
    qc.setQueryData<SheetFull>(qk.sheet(activeSheetId), (p) =>
      p ? { ...p, rows: [...p.rows, { ...res.data, computedCells: {} }] } : p,
    );
  }, [qc, activeSheetId]);

  // ── Exports ────────────────────────────────────────────────────────────────
  const handleExcelExport = useCallback(async () => {
    if (!sheet) return;
    setExportingExcel(true);
    try {
      const r = await fetch(`${EXCEL_API}/api/excel/score-sheet`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetName: sheet.name, subjectName: sheet.name, academicYear: sheet.academicYear,
          columns: sheet.columns.filter((c) => !c.isHidden).map((c) => ({ id: c.id, name: c.name, type: c.type, maxPoints: c.maxPoints, isHidden: c.isHidden })),
          rows: processedRows.map((r) => ({ studentName: r.studentName, indexNumber: r.indexNumber, computedCells: r.computedCells })),
        }),
      });
      if (!r.ok) throw new Error();
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement("a"); a.href = url; a.download = `${sheet.name}_${sheet.academicYear}.xlsx`; a.click();
      URL.revokeObjectURL(url); showToast("Excel fajl je preuzet.", true);
    } catch { showToast("Greška pri izvozu u Excel! Proverite vezu sa Evident-API servisom.", false); }
    finally { setExportingExcel(false); }
  }, [sheet, processedRows, showToast]);

  const handlePdfExport = useCallback(async () => {
    if (!sheet) return;
    setExportingPdf(true);
    try { await exportScoreSheetPdf({ ...sheet, rows: processedRows }, PDF_API); showToast("PDF preuzet.", true); }
    catch { showToast("Greška pri izvozu u PDF! Proverite vezu sa Evident-API servisom.", false); }
    finally { setExportingPdf(false); }
  }, [sheet, processedRows, showToast]);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <Layout wide>
      {toast && <Toast message={toast.message} ok={toast.ok} />}
      {confirm && <ConfirmDialog title={confirm.title} message={confirm.message} onConfirm={confirm.onConfirm} onCancel={() => setConfirm(null)} />}
      {showNewSheet && (
        <NewSheetModal onClose={() => setShowNewSheet(false)} onCreate={async (name, year) => {
          if (!subjectId) return;
          setShowNewSheet(false);
          const res = await scoreSheetService.create(subjectId, name, year);
          qc.setQueryData<SheetSummary[]>(qk.sheets(subjectId), (p) => [res.data, ...(p ?? [])]);
          setActiveSheetId(res.data.id);
        }} />
      )}
      {showAddCol && sheet && <AddColumnModal sheetColumns={sheet.columns} onClose={() => setShowAddCol(false)} onAdd={handleAddColumn} />}
      {editingCol && sheet && <EditColumnModal col={editingCol} sheetColumns={sheet.columns} onClose={() => setEditingCol(null)} onSave={handleEditCol} />}
      {showTransfer && sheet && (
        <TransferWizard sheet={sheet} allSheets={sheets} onClose={() => setShowTransfer(false)}
          onDone={() => activeSheetId && qc.invalidateQueries({ queryKey: qk.sheet(activeSheetId) })}
        />
      )}

      <div className="space-y-5">
        <PageHeader
          icon={<Table size={18} className="text-primary-600 mt-1" />}
          title="Tabele poena" subtitle="Tabelarni vizuelni editor za evidenciju i analizu poena"
          action={
            <div className="flex items-center gap-2 flex-wrap">
              {sheet && (
                <>
                  <Button variant="secondary" onClick={handleExcelExport} loading={exportingExcel} icon={<Download size={14} />}>
                    {exportingExcel ? "Generisanje..." : "Izvoz u Excel"}
                  </Button>
                  <Button variant="secondary" onClick={handlePdfExport} loading={exportingPdf} icon={<Download size={14} />}>
                    {exportingPdf ? "Generisanje..." : "Izvoz u PDF"}
                  </Button>
                  <Button variant="secondary" onClick={() => setShowTransfer(true)} icon={<Repeat size={14} />}>Prenos poena</Button>
                </>
              )}
              <SubjectSelector value={subjectId} onChange={handleSubjectChange} role="assistant" className="sm:w-64" />
            </div>
          }
        />

        {!subjectId && (
          <div className="text-center text-gray-400 py-16 card">
            <Table size={40} className="mx-auto mb-3 opacity-30" />
            Odaberite predmet da vidite tabele poena
          </div>
        )}

        {subjectId && (
          <>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {loadingSheets ? (
                <div className="flex gap-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-8 w-24 rounded-lg" />)}</div>
              ) : (
                <>
                  {sheets.map((s) => (
                    <div key={s.id}
                      className={`group flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap cursor-pointer transition-all border ${activeSheetId === s.id ? "bg-white border-gray-200 text-gray-900 shadow-sm" : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-100"}`}
                      onClick={() => setActiveSheetId(s.id)}
                    >
                      <Table size={13} />{s.name}
                      <span className="text-[10px] text-gray-400">{s.academicYear}</span>
                      <button onClick={(e) => {
                        e.stopPropagation();
                        setConfirm({
                          title: "Obriši tabelu", message: "Biće obrisana cela tabela. Ova akcija je trajna.",
                          onConfirm: async () => {
                            setConfirm(null);
                            await scoreSheetService.delete(s.id);
                            qc.setQueryData<SheetSummary[]>(qk.sheets(subjectId), (p) => p?.filter((x) => x.id !== s.id));
                            if (activeSheetId === s.id) setActiveSheetId(sheets.find((x) => x.id !== s.id)?.id ?? null);
                          },
                        });
                      }} className="hidden group-hover:flex w-4 h-4 items-center justify-center rounded text-gray-400 hover:text-red-500 hover:bg-red-50">
                        <X size={10} />
                      </button>
                    </div>
                  ))}
                  <Button variant="primary" onClick={() => setShowNewSheet(true)}><Plus size={13} />Nova tabela</Button>
                </>
              )}
            </div>

            {loadingSheet && <SkeletonTable rows={7} cols={5} />}

            {!loadingSheet && sheet && (
              <>
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
                    {(["grid", "stats"] as const).map((t) => (
                      <button key={t} onClick={() => setActiveTab(t)}
                        className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${activeTab === t ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
                        {t === "grid" ? <div className="flex"><Table className="mr-1" />Tabela</div> : <div className="flex"><BarChart className="mr-1" />Statistika</div>}
                      </button>
                    ))}
                  </div>
                </div>

                {activeTab === "grid" && (
                  <SheetGrid
                    sheet={sheet} visibleCols={visibleCols} hiddenCount={hiddenCount}
                    savingCell={savingCell} dragOverColId={dragOverColId}
                    onCellSave={handleCellSave} onRenameCol={handleRenameCol}
                    onDeleteCol={handleDeleteCol} onToggleHide={handleToggleHide}
                    onEditCol={setEditingCol} onDragStart={setDragColId}
                    onDragOver={(e, id) => { e.preventDefault(); setDragOverColId(id); }}
                    onDrop={handleColDrop} onDeleteRow={handleDeleteRow}
                    onUnhideAll={handleUnhideAll} onImportStudents={handleImportStudents}
                    onAddRow={handleAddRow} onAddCol={() => setShowAddCol(true)}
                    rows={processedRows} searchQuery={searchQuery} onSearchChange={setSearchQuery}
                    sortConfig={sortConfig} onSort={setSortConfig}
                  />
                )}
                {activeTab === "stats" && (
                  <div style={{ animation: "var(--animate-fade-in-up)" }}>
                    <StatsPanel sheet={sheet} />
                  </div>
                )}
              </>
            )}

            {!loadingSheet && !sheet && !loadingSheets && sheets.length === 0 && (
              <div className="text-center text-gray-400 py-12 card">
                <Table size={36} className="mx-auto mb-3 opacity-30" />
                <p className="text-sm mb-3">Nema tabela za ovaj predmet</p>
                <Button variant="primary" onClick={() => setShowNewSheet(true)} icon={<Plus size={14} />}>Kreiraj prvu tabelu</Button>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
