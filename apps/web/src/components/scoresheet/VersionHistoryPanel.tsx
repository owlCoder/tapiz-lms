// Panel for saving, restoring, and deleting named snapshots of a score sheet.
import { useState, useEffect, useCallback } from "react";
import { SheetFull } from "../../models/sheet/SheetFull";
import { SheetVersionSummary } from "../../models/sheet/SheetVersion";
import { History, RotateCcw, Plus, Trash, ChevronLeft, ChevronRight } from "../icons";
import { sheetVersionService } from "../../services/scoresheetVersionService";
import { ConfirmDialog } from "../ui/modals/ConfirmDialog";
import { Button } from "../ui/forms/Button";
import { SkeletonVersionList } from "../ui/skeleton/PageSkeletons";

function formatDate(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}. ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface Props {
  sheet: SheetFull;
  onRestore: (snapshot: SheetFull) => Promise<void>;
  onRequestClose?: () => void;
}

const PAGE_SIZE = 3;

export function VersionHistoryContent({ sheet, onRestore, onRequestClose }: Props) {
  const [versions, setVersions] = useState<SheetVersionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [restoring, setRestoring] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [label, setLabel] = useState("");
  const [confirmRestore, setConfirmRestore] = useState<SheetVersionSummary | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<SheetVersionSummary | null>(null);

  const [page, setPage] = useState(1);
  const [prevVersionCount, setPrevVersionCount] = useState(0);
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

  const [restoringFull, setRestoringFull] = useState(false);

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

  const totalPages = Math.ceil(versions.length / PAGE_SIZE);
  const startIndex = (page - 1) * PAGE_SIZE;
  const paginatedVersions = versions.slice(startIndex, startIndex + PAGE_SIZE);
  const canPrev = page > 1;
  const canNext = page < totalPages;

  const goPrev = () => { if (canPrev) setPage(p => p - 1); };
  const goNext = () => { if (canNext) setPage(p => p + 1); };

  const renderDesktopTable = () => (
    <div className="hidden md:block overflow-x-auto -mx-1">
      <table className="w-full text-sm" style={{ minWidth: '100%' }}>
        <thead className="bg-gray-50 border-b border-gray-100">
          <tr>
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Naziv</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Kreirano</th>
            <th className="text-right px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Akcije</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-primary-50">
          {paginatedVersions.map((v, idx) => (
            <tr key={v.id} className={`${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} transition-all hover:bg-none!`}>
              <td className="px-4 py-3 font-medium text-gray-800 wrap-break-word">
                {v.label}
              </td>
              <td className="px-4 py-3 text-primary-600 text-xs whitespace-nowrap">
                {formatDate(v.createdAt)}
              </td>
              <td className="px-4 py-3 text-right whitespace-nowrap">
                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="outline-secondary"
                    onClick={() => setConfirmRestore(v)}
                    disabled={restoring === v.id}
                    className="gap-1! text-xs! px-2.5! py-1.5! border-0!"
                    title="Vrati"
                  >
                    {restoring === v.id
                      ? <span className="w-3 h-3 rounded-full border-2 border-primary-700 border-t-transparent animate-spin" />
                      : <RotateCcw size={13} />}
                    <span className="hidden sm:inline">Vrati</span>
                  </Button>
                  <Button
                    variant="outline-danger"
                    onClick={() => setConfirmDelete(v)}
                    disabled={deleting === v.id}
                    className="gap-1! text-xs! px-2.5! py-1.5! border-0!"
                    title="Brisanje"
                  >
                    {deleting === v.id
                      ? <span className="w-3 h-3 rounded-full border-2 border-red-600 border-t-transparent animate-spin" />
                      : <Trash size={13} />}
                    <span className="hidden sm:inline">Brisanje</span>
                  </Button>
                </div>
              </td>
            </tr>
          ))}
          {paginatedVersions.length === 0 && (
            <tr>
              <td colSpan={3} className="text-center text-gray-400 text-sm py-8">Nema verzija na ovoj stranici</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );

  const renderMobileCards = () => (
    <div className="block md:hidden space-y-3">
      {paginatedVersions.map((v, idx) => (
        <div
          key={v.id}
          className={`p-4 rounded-xl border border-gray-100 transition-all ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
        >
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-start">
              <p className="font-medium text-gray-800 text-sm">{v.label}</p>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => setConfirmRestore(v)}
                  className="p-2 rounded-lg bg-primary-50 hover:bg-primary-100 text-white hover:text-primary-600"
                  title="Vrati"
                >
                  {restoring === v.id
                    ? <span className="w-3.5 h-3.5 rounded-full border-2 border-primary-700 border-t-transparent animate-spin" />
                    : <RotateCcw size={14} />}
                </button>
                <button
                  onClick={() => setConfirmDelete(v)}
                  className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-white hover:text-red-600"
                  title="Obriši"
                >
                  {deleting === v.id
                    ? <span className="w-3.5 h-3.5 rounded-full border-2 border-red-600 border-t-transparent animate-spin" />
                    : <Trash size={14} />}
                </button>
              </div>
            </div>
            <p className="text-xs text-gray-400">{formatDate(v.createdAt)}</p>
            {v.createdByName && <p className="text-xs text-gray-400">{v.createdByName}</p>}
          </div>
        </div>
      ))}
      {paginatedVersions.length === 0 && (
        <div className="text-center text-gray-400 text-sm py-8">Nema verzija na ovoj stranici</div>
      )}
    </div>
  );

  const renderPagination = () => {
    if (totalPages <= 1) return null;
    const from = startIndex + 1;
    const to = Math.min(startIndex + PAGE_SIZE, versions.length);
    return (
      <div className="flex items-center justify-between mt-4 pt-2 border-t border-gray-100">
        <div className="text-[11px] text-primary-600">
          {from}–{to} od {versions.length}
        </div>
        <div className="flex gap-2">
          <button
            onClick={goPrev}
            disabled={!canPrev}
            className="p-1.5 rounded-md border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
            title="Prethodna"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            onClick={goNext}
            disabled={!canNext}
            className="p-1.5 rounded-md border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
            title="Sledeća"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col">
      {restoringFull && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm rounded-2xl gap-3">
          <span className="w-8 h-8 rounded-full border-4 border-primary-200 border-t-primary-600 animate-spin" />
          <p className="text-sm font-medium text-gray-700">Vraćanje verzije...</p>
          <p className="text-xs text-gray-400">Molimo sačekajte</p>
        </div>
      )}
      <div className="mb-4 pb-3 border-b border-gray-100">
        <p className="text-xs text-gray-600">Tabela</p>
        <p className="text-sm font-medium text-gray-800">
          {sheet.name} <span className="text-gray-400 font-normal">· {sheet.academicYear}</span>
        </p>
      </div>

      { }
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
        <p className="text-[11px] text-gray-400 mt-1.5">Čuvaju se podaci svih redova, kolona i vrednosti.</p>
      </div>

      { }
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
            {renderDesktopTable()}
            {renderMobileCards()}
            {renderPagination()}
          </>
        )}
      </div>

      { }
      <div className="mt-4 pt-3 border-t border-gray-100 text-[11px] text-gray-400">
        Upotreba limita verzija: {versions.length}/50
      </div>

      { }
      {confirmRestore && (
        <ConfirmDialog
          title="Vraćanje verzije"
          description={
            <>
              Da li želite da vratite tabelu na verziju <span className="font-medium text-gray-800">„{confirmRestore.label}”</span>?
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
              Verzija <span className="font-medium text-gray-800">„{confirmDelete.label}”</span> će biti trajno obrisana.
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