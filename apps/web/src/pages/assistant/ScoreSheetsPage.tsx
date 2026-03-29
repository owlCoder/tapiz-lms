import { useState, useEffect, useCallback, useRef, useMemo } from "react";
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
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);

  // Memoized computed values
  const visibleCols = useMemo(() => sheet?.columns.filter(c => !c.isHidden) ?? [], [sheet?.columns]);
  const hiddenCount = useMemo(() => (sheet?.columns.length ?? 0) - visibleCols.length, [sheet?.columns.length, visibleCols.length]);

  // --- Data fetching ---
  const loadSheets = useCallback(async (id: number) => {
    setLoading(true);
    try {
      const res = await scoreSheetService.list(id);
      setSheets(res.data);
      // Only auto‑select the first sheet if none is currently selected
      if (res.data.length > 0 && !activeSheetId) {
        setActiveSheetId(res.data[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [activeSheetId]); // Depends on activeSheetId because of the conditional

  const loadSheet = useCallback(async (id: number) => {
    setLoadingSheet(true);
    try {
      const res = await scoreSheetService.get(id);
      const rows = res.data.rows.map(row => ({
        ...row,
        computedCells: applyFormulas({ ...row.computedCells }, res.data.columns)
      }));
      setSheet({ ...res.data, rows });
    } finally {
      setLoadingSheet(false);
    }
  }, []); // Stable – no dependencies

  // Effects – note that the first effect intentionally omits loadSheets to avoid a loop
  useEffect(() => {
    if (subjectId) {
      setActiveSheetId(null);
      setSheet(null);
      loadSheets(subjectId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectId]); // Only re‑run when subjectId changes

  useEffect(() => {
    if (activeSheetId) {
      loadSheet(activeSheetId);
    }
  }, [activeSheetId, loadSheet]); // loadSheet is stable, so this only runs when activeSheetId changes

  // --- Cell save ---
  const handleCellSave = useCallback((rowId: number, colId: number, value: string) => {
    setSheet(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        rows: prev.rows.map(r => r.id !== rowId ? r : {
          ...r,
          computedCells: applyFormulas({ ...r.computedCells, [colId]: value }, prev.columns)
        })
      };
    });

    saveQueue.current = saveQueue.current.then(async () => {
      setSavingCell(true);
      try {
        await scoreSheetService.setCell(rowId, colId, value);
      } finally {
        setSavingCell(false);
      }
    });
  }, []);

  // --- Column operations (stable) ---
  const handleRenameCol = useCallback(async (id: number, name: string) => {
    await scoreSheetService.updateColumn(id, { name });
    setSheet(p => p ? { ...p, columns: p.columns.map(c => c.id === id ? { ...c, name } : c) } : p);
  }, []);

  const handleToggleHide = useCallback(async (id: number, isHidden: boolean) => {
    await scoreSheetService.updateColumn(id, { isHidden });
    setSheet(p => p ? { ...p, columns: p.columns.map(c => c.id === id ? { ...c, isHidden } : c) } : p);
  }, []);

  const handleDeleteCol = useCallback((id: number) => {
    setConfirm({
      title: "Obriši kolonu",
      message: "Ova akcija je trajna.",
      onConfirm: async () => {
        setConfirm(null);
        await scoreSheetService.deleteColumn(id);
        setSheet(p => p ? { ...p, columns: p.columns.filter(c => c.id !== id) } : p);
        showToast("Kolona obrisana.", true);
      }
    });
  }, [showToast]);

  const handleDeleteRow = useCallback((id: number) => {
    setConfirm({
      title: "Obriši red",
      message: "Biće obrisan red i sve vrednosti.",
      onConfirm: async () => {
        setConfirm(null);
        await scoreSheetService.deleteRow(id);
        setSheet(p => p ? { ...p, rows: p.rows.filter(r => r.id !== id) } : p);
      }
    });
  }, []);

  const handleEditCol = useCallback(async (
    colId: number,
    updates: { name: string; type: string; maxPoints: number | null; formula: string | null }
  ) => {
    await scoreSheetService.updateColumn(colId, {
      name: updates.name,
      maxPoints: updates.maxPoints,
      formula: updates.formula
    });
    setSheet(prev => {
      if (!prev) return prev;
      const cols = prev.columns.map(c =>
        c.id === colId ? { ...c, ...updates, type: updates.type as SheetColumn["type"] } : c
      );
      return {
        ...prev,
        columns: cols,
        rows: prev.rows.map(r => ({
          ...r,
          computedCells: applyFormulas({ ...r.computedCells }, cols)
        }))
      };
    });
    setEditingCol(null);
    showToast("Kolona ažurirana.", true);
  }, [showToast]);

  const handleAddColumn = useCallback(async (
    name: string,
    type: string,
    maxPoints: number | null,
    formula: string | null
  ) => {
    if (!activeSheetId || !sheet) return;
    setShowAddCol(false);
    const res = await scoreSheetService.addColumn(activeSheetId, name, type, maxPoints, formula);
    const cols = [...sheet.columns, res.data];
    setSheet(p => p ? {
      ...p,
      columns: cols,
      rows: p.rows.map(r => ({
        ...r,
        computedCells: applyFormulas({ ...r.computedCells }, cols)
      }))
    } : p);
  }, [activeSheetId, sheet]);

  // --- Drag & drop ---
  const handleColDrop = useCallback(async (targetId: number) => {
    if (!sheet || !dragColId || dragColId === targetId) return;
    const cols = [...sheet.columns].sort((a, b) => a.position - b.position);
    const from = cols.findIndex(c => c.id === dragColId);
    const to = cols.findIndex(c => c.id === targetId);
    const reordered = [...cols];
    const [m] = reordered.splice(from, 1);
    reordered.splice(to, 0, m);
    const withPos = reordered.map((c, i) => ({ ...c, position: i }));
    setSheet(p => p ? { ...p, columns: withPos } : p);
    await scoreSheetService.reorderColumns(sheet.id, withPos.map(c => c.id));
    setDragColId(null);
    setDragOverColId(null);
  }, [sheet, dragColId]);

  // --- Exports ---
  const handleExcelExport = useCallback(async () => {
    if (!sheet) return;
    setExportingExcel(true);
    try {
      const r = await fetch(`${EXCEL_API}/api/excel/score-sheet`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetName: sheet.name,
          subjectName: sheet.name,
          academicYear: sheet.academicYear,
          columns: sheet.columns.filter(c => !c.isHidden).map(c => ({
            id: c.id,
            name: c.name,
            type: c.type,
            maxPoints: c.maxPoints,
            isHidden: c.isHidden
          })),
          rows: sheet.rows.map(r => ({
            studentName: r.studentName,
            indexNumber: r.indexNumber,
            computedCells: r.computedCells
          }))
        })
      });
      if (!r.ok) throw new Error();
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `${sheet.name}_${sheet.academicYear}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Excel fajl je preuzet.", true);
    } catch {
      showToast("Greška pri izvozu u Excel! Proverite vezu sa Evident-API servisom.", false);
    } finally {
      setExportingExcel(false);
    }
  }, [sheet, showToast]);

  const handlePdfExport = useCallback(async () => {
    if (!sheet) return;
    setExportingPdf(true);
    try {
      await exportScoreSheetPdf(sheet, PDF_API);
      showToast("PDF preuzet.", true);
    } catch {
      showToast("Greška pri izvozu u PDF! Proverite vezu sa Evident-API servisom.", false);
    } finally {
      setExportingPdf(false);
    }
  }, [sheet, showToast]);

  // --- Other handlers ---
  const handleUnhideAll = useCallback(async () => {
    if (!sheet) return;
    await Promise.all(sheet.columns.filter(c => c.isHidden).map(c => scoreSheetService.updateColumn(c.id, { isHidden: false })));
    setSheet(p => p ? { ...p, columns: p.columns.map(c => ({ ...c, isHidden: false })) } : p);
  }, [sheet]);

  const handleImportStudents = useCallback(async () => {
    if (!activeSheetId) return;
    try {
      const res = await scoreSheetService.importStudents(activeSheetId);
      showToast(res.data.added === 0 ? "Svi studenti su već u tabeli." : `Uvezeno ${res.data.added} studenata.`, res.data.added > 0);
      loadSheet(activeSheetId);
    } catch {
      showToast("Greška pri uvozu studenata.", false);
    }
  }, [activeSheetId, loadSheet, showToast]);

  const handleAddRow = useCallback(async () => {
    if (!activeSheetId) return;
    const res = await scoreSheetService.addRow(activeSheetId);
    setSheet(p => p ? { ...p, rows: [...p.rows, { ...res.data, computedCells: {} }] } : p);
  }, [activeSheetId]);

  const [searchQuery, setSearchQuery] = useState("");
  const [sortConfig, setSortConfig] = useState<{ colId: number | "studentName" | "indexNumber"; dir: "asc" | "desc" }>({
    colId: "indexNumber",
    dir: "asc",
  });

  // Memoizovani sortirani+filtrirani redovi
  const processedRows = useMemo(() => {
    if (!sheet) return [];

    let rows = [...sheet.rows];

    // Pretraga
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      rows = rows.filter(r =>
        r.studentName?.toLowerCase().includes(q) ||
        r.indexNumber?.toLowerCase().includes(q) ||
        visibleCols.some(c => (r.computedCells[c.id] ?? "").toString().toLowerCase().includes(q))
      );
    }

    // Sortiranje
    rows.sort((a, b) => {
      let aVal: string | number = "";
      let bVal: string | number = "";

      if (sortConfig.colId === "studentName") {
        aVal = a.studentName ?? "";
        bVal = b.studentName ?? "";
      } else if (sortConfig.colId === "indexNumber") {
        // Format "GODINA/BROJ" npr. "2021/0123"
        // Primarno: po broju (deo posle "/"), sekundarno: po godini upisa
        const parseIndex = (idx: string | null | undefined) => {
          // Format: "PR 55/2020" → prefix="PR", num=55, year=2020
          const match = (idx ?? "").match(/(\d+)\/(\d+)/);
          return match
            ? { num: parseInt(match[1], 10), year: parseInt(match[2], 10) }
            : { num: 0, year: 0 };
        };
        const ap = parseIndex(a.indexNumber);
        const bp = parseIndex(b.indexNumber);

        const numCmp = ap.num - bp.num;
        if (numCmp !== 0) return sortConfig.dir === "asc" ? numCmp : -numCmp;

        const yearCmp = ap.year - bp.year;
        return sortConfig.dir === "asc" ? yearCmp : -yearCmp;
      } else {
        aVal = a.computedCells[sortConfig.colId] ?? "";
        bVal = b.computedCells[sortConfig.colId] ?? "";
      }

      // Pokušaj numeričko poređenje
      const aNum = parseFloat(String(aVal));
      const bNum = parseFloat(String(bVal));
      const cmp = !isNaN(aNum) && !isNaN(bNum)
        ? aNum - bNum
        : String(aVal).localeCompare(String(bVal), "sr");

      return sortConfig.dir === "asc" ? cmp : -cmp;
    });

    return rows;
  }, [sheet, searchQuery, sortConfig, visibleCols]);

  // Reset pretrage kad se promeni sheet
  useEffect(() => {
    setSearchQuery("");
    setSortConfig({ colId: "indexNumber", dir: "asc" });
  }, [activeSheetId]);

  // --- Render (unchanged, except using memoized values) ---
  return (
    <Layout wide>
      {toast && <Toast message={toast.message} ok={toast.ok} />}
      {confirm && <ConfirmDialog title={confirm.title} message={confirm.message} onConfirm={confirm.onConfirm} onCancel={() => setConfirm(null)} />}
      {showNewSheet && (
        <NewSheetModal
          onClose={() => setShowNewSheet(false)}
          onCreate={async (name, year) => {
            if (!subjectId) return;
            setShowNewSheet(false);
            const res = await scoreSheetService.create(subjectId, name, year);
            setSheets(p => [res.data, ...p]);
            setActiveSheetId(res.data.id);
          }}
        />
      )}
      {showAddCol && sheet && (
        <AddColumnModal sheetColumns={sheet.columns} onClose={() => setShowAddCol(false)} onAdd={handleAddColumn} />
      )}
      {editingCol && sheet && (
        <EditColumnModal col={editingCol} sheetColumns={sheet.columns} onClose={() => setEditingCol(null)} onSave={handleEditCol} />
      )}
      {showTransfer && sheet && (
        <TransferWizard sheet={sheet} allSheets={sheets} onClose={() => setShowTransfer(false)} onDone={() => activeSheetId && loadSheet(activeSheetId)} />
      )}

      <div className="space-y-5">
        <PageHeader
          title="Tabele poena"
          subtitle="Spreadsheet editor za evidenciju i analizu poena"
          action={
            <div className="flex items-center gap-2 flex-wrap">
              {sheet && (
                <>
                  <Button
                    variant="secondary"
                    onClick={handleExcelExport}
                    loading={exportingExcel}
                    icon={<Icon.Download size={14} />}
                  >
                    {exportingExcel ? "Generisanje..." : "Izvoz u Excel"}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={handlePdfExport}
                    loading={exportingPdf}
                    icon={<Icon.Download size={14} />}
                  >
                    {exportingPdf ? "Generisanje..." : "Izvoz u PDF"}
                  </Button>
                  <Button variant="secondary" onClick={() => setShowTransfer(true)} icon={<Icon.Repeat size={14} />}>
                    Prenos poena
                  </Button>
                </>
              )}
              <SubjectSelector value={subjectId} onChange={setSubjectId} role="assistant" className="sm:w-64" />
            </div>
          }
        />

        {!subjectId && (
          <div className="text-center text-gray-400 py-16 card">
            <Icon.Table size={40} className="mx-auto mb-3 opacity-30" />
            Odaberite predmet da vidite tabele poena
          </div>
        )}

        {subjectId && (
          <>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {loading ? (
                <div className="flex gap-2">
                  {[0, 1, 2].map(i => (
                    <Skeleton key={i} className="h-8 w-24 rounded-lg" />
                  ))}
                </div>
              ) : (
                <>
                  {sheets.map(s => (
                    <div
                      key={s.id}
                      className={`group flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap cursor-pointer transition-all border ${
                        activeSheetId === s.id
                          ? "bg-white border-gray-200 text-gray-900 shadow-sm"
                          : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-100"
                      }`}
                      onClick={() => setActiveSheetId(s.id)}
                    >
                      <Icon.Table size={13} />
                      {s.name}
                      <span className="text-[10px] text-gray-400">{s.academicYear}</span>
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          setConfirm({
                            title: "Obriši tabelu",
                            message: "Biće obrisana cela tabela. Ova akcija je trajna.",
                            onConfirm: async () => {
                              setConfirm(null);
                              await scoreSheetService.delete(s.id);
                              setSheets(p => p.filter(x => x.id !== s.id));
                              if (activeSheetId === s.id) {
                                setActiveSheetId(sheets.find(x => x.id !== s.id)?.id ?? null);
                                setSheet(null);
                              }
                            }
                          });
                        }}
                        className="hidden group-hover:flex w-4 h-4 items-center justify-center rounded text-gray-400 hover:text-red-500 hover:bg-red-50"
                      >
                        <Icon.X size={10} />
                      </button>
                    </div>
                  ))}
                  <Button variant="primary" onClick={() => setShowNewSheet(true)}>
                    <Icon.Plus size={13} />
                    Nova tabela
                  </Button>
                </>
              )}
            </div>

            {loadingSheet && <SkeletonTable rows={7} cols={5} />}

            {!loadingSheet && sheet && (
              <>
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
                    {(["grid", "stats"] as const).map(t => (
                      <button
                        key={t}
                        onClick={() => setActiveTab(t)}
                        className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                          activeTab === t ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                        }`}
                      >
                        {t === "grid" ? "Tabela" : "Statistike"}
                      </button>
                    ))}
                  </div>
                </div>

                {activeTab === "grid" && (
                  <SheetGrid
                    sheet={sheet}
                    visibleCols={visibleCols}
                    hiddenCount={hiddenCount}
                    savingCell={savingCell}
                    dragOverColId={dragOverColId}
                    onCellSave={handleCellSave}
                    onRenameCol={handleRenameCol}
                    onDeleteCol={handleDeleteCol}
                    onToggleHide={handleToggleHide}
                    onEditCol={setEditingCol}
                    onDragStart={setDragColId}
                    onDragOver={(e, id) => {
                      e.preventDefault();
                      setDragOverColId(id);
                    }}
                    onDrop={handleColDrop}
                    onDeleteRow={handleDeleteRow}
                    onUnhideAll={handleUnhideAll}
                    onImportStudents={handleImportStudents}
                    onAddRow={handleAddRow}
                    onAddCol={() => setShowAddCol(true)}
                    rows={processedRows}
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    sortConfig={sortConfig}
                    onSort={setSortConfig}
                  />
                )}
                {activeTab === "stats" && (
                  <div style={{ animation: "var(--animate-fade-in-up)" }}>
                    <StatsPanel sheet={sheet} />
                  </div>
                )}
              </>
            )}

            {!loadingSheet && !sheet && !loading && sheets.length === 0 && (
              <div className="text-center text-gray-400 py-12 card">
                <Icon.Table size={36} className="mx-auto mb-3 opacity-30" />
                <p className="text-sm mb-3">Nema tabela za ovaj predmet</p>
                <Button variant="primary" onClick={() => setShowNewSheet(true)} icon={<Icon.Plus size={14} />}>
                  Kreiraj prvu tabelu
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}