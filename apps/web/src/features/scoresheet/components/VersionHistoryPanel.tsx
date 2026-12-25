// VersionHistoryContent - read-only list of auto-created versions with restore and diff support.
import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useNamespace } from "../../../i18n/useNamespace";
import { SheetFull } from "../../../shared/models/SheetFull";
import { SheetVersionSummary } from "../../../shared/models/SheetVersion";
import { History } from "@tapizlabs/ui";
import { sheetVersionService } from "@tapizlabs/sdk/score-sheets";
import { SkeletonVersionList } from "../../../shared/components/ui/skeleton/page-skeletons";
import { VersionMobileCards } from "./versioning/VersionMobileCards";
import { VersionTable } from "./versioning/VersionTable";
import { VersionDiffModal } from "./versioning/VersionDiffPanel";
import { Pagination } from "../../../shared/components/shared/Pagination";

function formatDate(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}. ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface Props {
  sheet: SheetFull;
  /** Live current sheet passed down so VersionDiffModal can offer "vs Current" mode */
  currentSheet?: SheetFull;
}

const PAGE_SIZE = 3;

export function VersionHistoryContent({ sheet, currentSheet }: Props) {
  const { t } = useNamespace("scoresheet");
  const { t: tc } = useTranslation("common");
  const [versions, setVersions] = useState<SheetVersionSummary[]>([]);
  const [loading, setLoading] = useState(true);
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
          <div className="mb-4 pb-3 border-b border-border">
            <p className="text-xs text-txt-2">{t("versionHistory.sheetLabel")}</p>
            <p className="text-sm font-medium text-txt-1">
              {sheet.name}{" "}
              <span className="text-txt-3 font-normal">· {sheet.academicYear}</span>
            </p>
          </div>

          {/* Info about auto-versioning */}
          <div className="mb-4 px-3 py-2.5 bg-tint-lavender rounded-lg border border-(--tapiz-selected-border)">
            <p className="text-xs text-primary-300 font-medium">{t("autoVersion.title")}</p>
            <p className="text-2xs text-primary-500 mt-0.5">
              {t("autoVersion.desc")}
            </p>
          </div>

          {/* Compare-base banner */}
          {compareBase && (
            <div className="mb-3 flex items-center justify-between gap-2 px-3 py-2 bg-(--tapiz-selected-soft) rounded-lg border border-(--tapiz-selected-border)">
              <p className="text-xs text-primary-300">
                <span className="font-semibold">{t("versionHistory.compareBaseLabel")}</span> {compareBase.label} - {t("versionHistory.compareHint")}
              </p>
              <button
                onClick={() => setCompareBase(null)}
                className="text-3xs text-primary-300/70 hover:text-primary-300 font-medium whitespace-nowrap transition-colors"
              >
                {tc("common.cancel")}
              </button>
            </div>
          )}

          {/* Version list */}
          <div className="max-h-[55vh] overflow-y-auto -mx-1 px-1">
            {loading ? (
              <SkeletonVersionList />
            ) : versions.length === 0 ? (
              <div className="text-center py-8 text-txt-3">
                <History size={28} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">{t("versionHistory.emptyTitle")}</p>
                <p className="text-xs mt-1 opacity-70">{t("versionHistory.emptyDesc")}</p>
              </div>
            ) : (
              <>
                <VersionTable
                  versions={paginatedVersions}
                  deleting={null}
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
                  deleting={null}
                  onDelete={undefined}
                  formatDate={formatDate}
                  vsCurrentLoading={vsCurrentLoading}
                  onVsCurrent={currentSheet ? handleVsCurrent : undefined}
                  compareBase={compareBase}
                  onSelectCompareBase={versions.length > 1 ? handleSelectCompareBase : undefined}
                  compareLoading={compareLoading}
                />
                {totalPages > 1 && (
                  <Pagination
                    page={page}
                    totalPages={totalPages}
                    onChange={setPage}
                    totalItems={versions.length}
                    pageSize={PAGE_SIZE}
                  />
                )}
              </>
            )}
          </div>

          {/* Usage */}
          <div className="mt-4 pt-3 border-t border-border text-2xs text-txt-3">
            {t("versionHistory.savedCount", { count: versions.length })}
          </div>
        </>
      )}

    </div>
  );
}

