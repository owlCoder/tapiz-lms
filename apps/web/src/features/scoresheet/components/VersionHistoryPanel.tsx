// VersionHistoryContent — read-only list of auto-created versions with restore and diff support.
import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useNamespace } from "../../../i18n/useNamespace";
import { SheetFull } from "../../../shared/models/SheetFull";
import { SheetVersionSummary } from "../../../shared/models/SheetVersion";
import { History, RotateCcw } from "../../../shared/components/icons";
import { sheetVersionService } from "../services/scoresheetVersionService";
import { ConfirmDialog } from "../../../shared/components/ui/modals/ConfirmDialog";
import { SkeletonVersionList } from "../../../shared/components/ui/skeleton/page-skeletons";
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
  const { t } = useNamespace("scoresheet");
  const { t: tc } = useTranslation("common");
  const [versions, setVersions] = useState<SheetVersionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [restoring, setRestoring] = useState<number | null>(null);
  const [restoringFull, setRestoringFull] = useState(false);
  const [confirmRestore, setConfirmRestore] = useState<SheetVersionSummary | null>(null);
  const [page, setPage] = useState(1);
  const [prevVersionCount, setPrevVersionCount] = useState(0);

  const [diffResult, setDiffResult] = useState<{
    base: SheetVersionSummary;
    baseSnapshot: SheetFull;
    target?: SheetVersionSummary;
    targetSnapshot?: SheetFull;
  } | null>(null);

  const [vsCurrentLoading, setVsCurrentLoading] = useState<number | null>(null);
  const [compareBase, setCompareBase] = useState<SheetVersionSummary | null>(null);
  const [compareLoading, setCompareLoading] = useState<number | null>(null);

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

  const handleVsCurrent = async (v: SheetVersionSummary) => {
    setVsCurrentLoading(v.id);
    try {
      const snap = await sheetVersionService.getSnapshot(sheet.id, v.id);
      setDiffResult({ base: v, baseSnapshot: snap });
    } finally {
      setVsCurrentLoading(null);
    }
  };

  const handleSelectCompareBase = async (v: SheetVersionSummary) => {
    // If already selected as base ? deselect
    if (compareBase?.id === v.id) {
      setCompareBase(null);
      return;
    }
    // If a base is already selected ? this is the target, open diff
    if (compareBase) {
      setCompareLoading(v.id);
      try {
        const [baseSnap, targetSnap] = await Promise.all([
          sheetVersionService.getSnapshot(sheet.id, compareBase.id),
          sheetVersionService.getSnapshot(sheet.id, v.id),
        ]);
        setCompareBase(null);
        setDiffResult({ base: compareBase, baseSnapshot: baseSnap, target: v, targetSnapshot: targetSnap });
      } finally {
        setCompareLoading(null);
      }
      return;
    }
    // No base yet ? set this as base
    setCompareBase(v);
  };

  const totalPages = Math.ceil(versions.length / PAGE_SIZE);
  const startIndex = (page - 1) * PAGE_SIZE;
  const paginatedVersions = versions.slice(startIndex, startIndex + PAGE_SIZE);

  return (
    <div className="flex flex-col relative">
      {restoringFull && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm rounded-2xl gap-3">
          <span className="w-8 h-8 rounded-full border-4 border-primary-200 border-t-primary-600 animate-spin" />
          <p className="text-sm font-medium text-gray-700">{t("versionHistory.restoring")}</p>
          <p className="text-xs text-gray-400">Molimo sačekajte</p>
        </div>
      )}

      {/* Modal za diff */}
      {diffResult && (
        <VersionDiffModal
          isOpen={true}
          onClose={() => setDiffResult(null)}
          baseVersion={diffResult.base}
          baseSnapshot={diffResult.baseSnapshot}
          currentSheet={diffResult.targetSnapshot ?? currentSheet}
          newerLabel={diffResult.target?.label}
        />
      )}

      {/* Normal view */}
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

          {/* Info about auto-versioning */}
          <div className="mb-4 px-3 py-2.5 bg-primary-50 rounded-lg border border-primary-100">
            <p className="text-xs text-primary-700 font-medium">{t("autoVersion.title")}</p>
            <p className="text-[11px] text-primary-500 mt-0.5">
              {t("autoVersion.desc")}
            </p>
          </div>

          {/* Compare-base banner */}
          {compareBase && (
            <div className="mb-3 flex items-center justify-between gap-2 px-3 py-2 bg-violet-50 rounded-lg border border-violet-200">
              <p className="text-xs text-violet-700">
                <span className="font-semibold">Osnova:</span> {compareBase.label} — izaberite drugu verziju za poređenje
              </p>
              <button
                onClick={() => setCompareBase(null)}
                className="text-[10px] text-violet-500 hover:text-violet-700 font-medium whitespace-nowrap"
              >
                {tc("common.cancel")}
              </button>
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
                <p className="text-xs mt-1 opacity-70">Verzija će biti kreirana nakon prve izmene</p>
              </div>
            ) : (
              <>
                <VersionTable
                  versions={paginatedVersions}
                  restoring={restoring}
                  deleting={null}
                  onRestore={setConfirmRestore}
                  onDelete={undefined}
                  formatDate={formatDate}
                  vsCurrentLoading={vsCurrentLoading}
                  onVsCurrent={currentSheet ? handleVsCurrent : undefined}
                  compareBase={compareBase}
                  onSelectCompareBase={versions.length > 1 ? handleSelectCompareBase : undefined}
                  compareLoading={compareLoading}
                />
                <VersionMobileCards
                  versions={paginatedVersions}
                  restoring={restoring}
                  deleting={null}
                  onRestore={setConfirmRestore}
                  onDelete={undefined}
                  formatDate={formatDate}
                  vsCurrentLoading={vsCurrentLoading}
                  onVsCurrent={currentSheet ? handleVsCurrent : undefined}
                  compareBase={compareBase}
                  onSelectCompareBase={versions.length > 1 ? handleSelectCompareBase : undefined}
                  compareLoading={compareLoading}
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
            Sačuvane verzije: {versions.length}/30
          </div>
        </>
      )}

      {confirmRestore && (
        <ConfirmDialog
          title={t("versionHistory.restoreTitle")}
          description={
            <>
              Da li želite da vratite tabelu na verziju{" "}
              <span className="font-medium text-gray-800">„{confirmRestore.label}"</span>?
              <br />
              Trenutno stanje će biti izgubljeno ako nije sačuvano.
            </>
          }
          confirmLabel={t("versionHistory.restoreLabel")}
          loading={restoring === confirmRestore.id}
          onConfirm={handleRestore}
          onCancel={() => setConfirmRestore(null)}
          icon={<RotateCcw size={22} className="text-primary-600" />}
        />
      )}
    </div>
  );
}
