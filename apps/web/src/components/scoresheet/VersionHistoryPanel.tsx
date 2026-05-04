// VersionHistoryContent.tsx (prilagođen za VersionDiffModal)
import { useState, useEffect, useCallback } from "react";
import { SheetFull } from "../../models/sheet/SheetFull";
import { SheetVersionSummary } from "../../models/sheet/SheetVersion";
import { History, RotateCcw, Plus, Trash, GitCompare, X, Compare } from "../icons";
import { sheetVersionService } from "../../services/scoresheetVersionService";
import { ConfirmDialog } from "../ui/modals/ConfirmDialog";
import { Button } from "../ui/forms/Button";
import { SkeletonVersionList } from "../ui/skeleton/PageSkeletons";
import { VersionMobileCards } from "./versioning/VersionMobileCards";
import { VersionTable } from "./versioning/VersionTable";
import { VersionPagination } from "./versioning/VersionPagination";
import { VersionDiffModal } from "./versioning/VersionDiffPanel";

function formatDate(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}. ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface Props {
  sheet: SheetFull;
  onRestore: (snapshot: SheetFull) => Promise<void>;
  onRequestClose?: () => void;
  /** Live current sheet passed down so VersionDiffModal can offer "vs Current" mode */
  currentSheet?: SheetFull;
}

const PAGE_SIZE = 3;

export function VersionHistoryContent({ sheet, onRestore, onRequestClose, currentSheet }: Props) {
  const [versions, setVersions] = useState<SheetVersionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [restoringFull, setRestoringFull] = useState(false);
  const [label, setLabel] = useState("");
  const [confirmRestore, setConfirmRestore] = useState<SheetVersionSummary | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<SheetVersionSummary | null>(null);
  const [page, setPage] = useState(1);
  const [prevVersionCount, setPrevVersionCount] = useState(0);

  const [diffSelecting, setDiffSelecting] = useState(false);
  const [diffSelected, setDiffSelected] = useState<number[]>([]);
  const [diffLoading, setDiffLoading] = useState(false);
  const [diffResult, setDiffResult] = useState<{
    base: SheetVersionSummary;
    compare: SheetVersionSummary;
    baseSnapshot: SheetFull;
    compareSnapshot: SheetFull;
  } | null>(null);

  // ── Vs-Current state (quick compare single version vs live sheet) ──────────
  const [vsCurrentLoading, setVsCurrentLoading] = useState<number | null>(null);

  if (versions.length !== prevVersionCount) {
    setPrevVersionCount(versions.length);
    setPage(1);
  }

  const loadVersions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await sheetVersionService.list(sheet.id);
      setVersions(data);
    } finally {
      setLoading(false);
    }
  }, [sheet.id]);

  useEffect(() => { (async () => { await loadVersions(); })(); }, [loadVersions]);

  // ── Handlers ─────────────────────────────────────────────────────────────

  const handleSave = async () => {
    if (!label.trim()) return;
    setSaving(true);
    try {
      const v = await sheetVersionService.save(sheet.id, label.trim(), sheet);
      setVersions(prev => [v, ...prev]);
      setLabel("");
    } finally {
      setSaving(false);
    }
  };

  const handleRestore = async () => {
    if (!confirmRestore) return;
    setRestoring(confirmRestore.id);
    setRestoringFull(true);
    setConfirmRestore(null);
    try {
      const snapshot = await sheetVersionService.getSnapshot(sheet.id, confirmRestore.id);
      await onRestore(snapshot);
      onRequestClose?.();
    } finally {
      setRestoring(null);
      setRestoringFull(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(confirmDelete.id);
    try {
      await sheetVersionService.delete(sheet.id, confirmDelete.id);
      setVersions(prev => prev.filter(v => v.id !== confirmDelete.id));
    } finally {
      setDeleting(null);
      setConfirmDelete(null);
    }
  };

  // ── Diff handlers ──────────────────────────────────────────────────────────

  const handleDiffSelect = (id: number) => {
    setDiffSelected(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      if (prev.length < 2) return [...prev, id];
      return prev;
    });
  };

  const handleStartDiff = () => {
    setDiffSelecting(true);
    setDiffSelected([]);
    setDiffResult(null);
  };

  const handleCancelDiff = () => {
    setDiffSelecting(false);
    setDiffSelected([]);
  };

  const handleRunDiff = async () => {
    if (diffSelected.length !== 2) return;
    setDiffLoading(true);
    try {
      const [snapA, snapB] = await Promise.all([
        sheetVersionService.getSnapshot(sheet.id, diffSelected[0]),
        sheetVersionService.getSnapshot(sheet.id, diffSelected[1]),
      ]);
      const versionA = versions.find(v => v.id === diffSelected[0])!;
      const versionB = versions.find(v => v.id === diffSelected[1])!;
      setDiffResult({
        base: versionA,
        compare: versionB,
        baseSnapshot: snapA,
        compareSnapshot: snapB,
      });
      setDiffSelecting(false);
      setDiffSelected([]);
    } finally {
      setDiffLoading(false);
    }
  };

  // Quick "compare this version vs current table" – opens diff modal directly
  const handleVsCurrent = async (v: SheetVersionSummary) => {
    setVsCurrentLoading(v.id);
    try {
      const snap = await sheetVersionService.getSnapshot(sheet.id, v.id);
      // We pass the same version as both base/compare — the modal will use
      // the "version-vs-current" mode automatically since currentSheet is provided.
      setDiffResult({ base: v, compare: v, baseSnapshot: snap, compareSnapshot: snap });
    } finally {
      setVsCurrentLoading(null);
    }
  };

  const totalPages = Math.ceil(versions.length / PAGE_SIZE);
  const startIndex = (page - 1) * PAGE_SIZE;
  const paginatedVersions = versions.slice(startIndex, startIndex + PAGE_SIZE);

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col relative">
      {restoringFull && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm rounded-2xl gap-3">
          <span className="w-8 h-8 rounded-full border-4 border-primary-200 border-t-primary-600 animate-spin" />
          <p className="text-sm font-medium text-gray-700">Vraćanje verzije...</p>
          <p className="text-xs text-gray-400">Molimo sačekajte</p>
        </div>
      )}

      {/* ── Modal za diff ── */}
      {diffResult && (
        <VersionDiffModal
          isOpen={true}
          onClose={() => setDiffResult(null)}
          baseVersion={diffResult.base}
          compareVersion={diffResult.compare}
          baseSnapshot={diffResult.baseSnapshot}
          compareSnapshot={diffResult.compareSnapshot}
          formatDate={formatDate}
          currentSheet={currentSheet}
        />
      )}

      {/* ── Normal view (sakriven dok je modal otvoren) ── */}
      {!diffResult && (
        <>
          {/* Sheet info */}
          <div className="mb-4 pb-3 border-b border-gray-100">
            <p className="text-xs text-gray-600">Tabela</p>
            <p className="text-sm font-medium text-gray-800">
              {sheet.name}{" "}
              <span className="text-gray-400 font-normal">· {sheet.academicYear}</span>
            </p>
          </div>

          {/* Save current state */}
          <div className="mb-4">
            <p className="text-xs font-medium text-gray-600 mb-2">Čuvanje trenutnog stanja</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={label}
                onChange={e => setLabel(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") handleSave(); }}
                placeholder="Naziv verzije (npr. 'Pre ispita')"
                className="flex-1 px-3 py-2 text-xs border border-gray-200 rounded-lg outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-100 bg-white"
                maxLength={80}
              />
              <Button
                variant="primary"
                onClick={handleSave}
                disabled={!label.trim() || saving}
                className="rounded-lg text-xs font-medium transition-colors disabled:opacity-40"
              >
                {saving
                  ? <span className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  : <Plus size={14} className="-mr-1" />}
                Čuvanje
              </Button>
            </div>
            <p className="text-[11px] text-gray-400 mt-1.5">
              Čuvaju se podaci svih redova, kolona i vrednosti.
            </p>
          </div>

          {/* ── Diff toolbar ── */}
          {versions.length >= 2 && (
            <div className="mb-3">
              {!diffSelecting ? (
                <button
                  onClick={handleStartDiff}
                  className="flex items-center gap-2 w-full px-3 py-2 rounded-lg border border-dashed border-primary-200 text-primary-600 hover:bg-primary-50 hover:border-primary-300 transition-all text-xs font-semibold"
                >
                  <Compare size={14} />
                  Poređenje 2 verzije izmene
                </button>
              ) : (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-primary-50 border border-primary-200">
                  <GitCompare size={14} className="text-primary-600 shrink-0" />
                  <p className="text-xs text-primary-700 font-medium flex-1">
                    {diffSelected.length === 0 && "Izaberite prvu verziju za poređenje"}
                    {diffSelected.length === 1 && "Izaberite drugu verziju za poređenje"}
                    {diffSelected.length === 2 && "Obe verzije izabrane"}
                  </p>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {diffSelected.length === 2 && (
                      <Button
                        variant="outline-secondary"
                        onClick={handleRunDiff}
                        disabled={diffLoading}
                        className="text-xs! py-1! px-2.5! gap-1! bg-primary-100 hover:bg-primary-100/70 border-primary-200 text-primary-600"
                      >
                        {diffLoading
                          ? <span className="w-3 h-3 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" />
                          : <Compare size={12} />}
                        Poređenje
                      </Button>
                    )}
                    <button
                      onClick={handleCancelDiff}
                      className="p-1 rounded hover:bg-primary-100 text-primary-500 transition-colors"
                      title="Otkaži"
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Version list */}
          <div className="max-h-[55vh] overflow-y-auto -mx-1 px-1">
            {loading ? (
              <SkeletonVersionList rows={3} />
            ) : versions.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <History size={28} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">Nema sačuvanih verzija</p>
              </div>
            ) : (
              <>
                <VersionTable
                  versions={paginatedVersions}
                  restoring={restoring}
                  deleting={deleting}
                  onRestore={setConfirmRestore}
                  onDelete={setConfirmDelete}
                  formatDate={formatDate}
                  diffSelecting={diffSelecting}
                  diffSelected={diffSelected}
                  onDiffSelect={handleDiffSelect}
                  vsCurrentLoading={vsCurrentLoading}
                  onVsCurrent={currentSheet ? handleVsCurrent : undefined}
                />
                <VersionMobileCards
                  versions={paginatedVersions}
                  restoring={restoring}
                  deleting={deleting}
                  onRestore={setConfirmRestore}
                  onDelete={setConfirmDelete}
                  formatDate={formatDate}
                  diffSelecting={diffSelecting}
                  diffSelected={diffSelected}
                  onDiffSelect={handleDiffSelect}
                  vsCurrentLoading={vsCurrentLoading}
                  onVsCurrent={currentSheet ? handleVsCurrent : undefined}
                />
                <VersionPagination
                  page={page}
                  totalPages={totalPages}
                  totalCount={versions.length}
                  pageSize={PAGE_SIZE}
                  onPrev={() => setPage(p => p - 1)}
                  onNext={() => setPage(p => p + 1)}
                />
              </>
            )}
          </div>

          {/* Usage */}
          <div className="mt-4 pt-3 border-t border-gray-100 text-[11px] text-gray-400">
            Upotreba limita verzija: {versions.length}/50
          </div>
        </>
      )}

      {confirmRestore && (
        <ConfirmDialog
          title="Vraćanje verzije"
          description={
            <>
              Da li želite da vratite tabelu na verziju{" "}
              <span className="font-medium text-gray-800">„{confirmRestore.label}"</span>?
              <br />
              Trenutno stanje će biti izgubljeno ako nije sačuvano.
            </>
          }
          confirmLabel="Vraćanje"
          loading={restoring === confirmRestore.id}
          onConfirm={handleRestore}
          onCancel={() => setConfirmRestore(null)}
          icon={<RotateCcw size={22} className="text-primary-600" />}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          title="Brisanje verzije"
          description={
            <>
              Verzija{" "}
              <span className="font-medium text-gray-800">„{confirmDelete.label}"</span>{" "}
              će biti trajno obrisana.
            </>
          }
          confirmLabel="Brisanje"
          loading={deleting === confirmDelete.id}
          onConfirm={handleDelete}
          onCancel={() => setConfirmDelete(null)}
          icon={<Trash size={22} className="text-red-600" />}
          danger
        />
      )}
    </div>
  );
}