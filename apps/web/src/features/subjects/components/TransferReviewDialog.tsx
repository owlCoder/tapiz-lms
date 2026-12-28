import { useState } from "react";
import { BaseModal, Button, Check, EmptyState, FormError, GitCompare, Select, Switch } from "@stative/ui";
import { SkeletonRows } from "../../../shared/components/ui/skeleton/SkeletonLoaderRows";
import { useNamespace } from "../../../i18n/useNamespace";
import type { Subject } from "../../../shared/models/Subject";
import { useYearSheets } from "../hooks/useYearSheets";
import { comparableSheets } from "../models/newYear";
import { toggled } from "../models/toggled";
import { compareYears, rowDiffers } from "../models/transferReview";
import { TransferReviewTable } from "./TransferReviewTable";

interface TransferReviewDialogProps {
  /** The year being checked. */
  subject: Subject;
  /** The years of the course before it, newest first. */
  earlier: Subject[];
  onClose: () => void;
}

/** The points of an earlier year beside those of this one, for the students in both. */
export function TransferReviewDialog({ subject, earlier, onClose }: TransferReviewDialogProps) {
  const { t } = useNamespace("subjects");
  const [olderId, setOlderId] = useState(earlier[0]!.id);
  const [sheetId, setSheetId] = useState<number | null>(null);
  // Columns ticked or unticked by hand; the rest follow whether the new year has points in them.
  const [flipped, setFlipped] = useState<Set<number>>(new Set());
  const [onlyDifferent, setOnlyDifferent] = useState(false);
  const older = earlier.find((year) => year.id === olderId) ?? earlier[0]!;
  const before = useYearSheets(older.id);
  const after = useYearSheets(subject.id);

  const pairs = comparableSheets(before.data ?? [], after.data ?? []);
  const pair = pairs.find(([, newer]) => newer.id === sheetId) ?? pairs[0];
  const comparison = pair ? compareYears(pair[0], pair[1]) : null;
  const shown = comparison?.columns.flatMap((column, at) => (column.used !== flipped.has(column.newerId) ? [at] : [])) ?? [];
  const differing = comparison?.rows.filter((row) => rowDiffers(row, shown)) ?? [];
  const rows = onlyDifferent ? differing : comparison?.rows ?? [];

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      size="2xl"
      icon={<GitCompare size={18} />}
      title={t("review.title")}
      subtitle={t("review.subtitle", { name: subject.name, older: older.academicYear, newer: subject.academicYear })}
      footer={<Button variant="primary" icon={<Check size={15} />} onClick={onClose}>{t("newYear.finish")}</Button>}
    >
      <div className="min-h-80 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {earlier.length > 1 && (
            <Select aria-label={t("review.olderLabel")} className="input-field" value={older.id} onChange={(event) => { setOlderId(Number(event.target.value)); setSheetId(null); setFlipped(new Set()); }}>
              {earlier.map((year) => <option key={year.id} value={year.id}>{year.academicYear}</option>)}
            </Select>
          )}
          {pairs.length > 1 && pair && (
            <Select aria-label={t("newYear.sheetLabel")} className="input-field" value={pair[1].id} onChange={(event) => { setSheetId(Number(event.target.value)); setFlipped(new Set()); }}>
              {pairs.map(([, newer]) => <option key={newer.id} value={newer.id}>{newer.name}</option>)}
            </Select>
          )}
        </div>
        {before.isLoading || after.isLoading ? (
          <SkeletonRows />
        ) : before.isError || after.isError ? (
          <FormError message={t("newYear.loadFailed")} />
        ) : !comparison || comparison.rows.length === 0 ? (
          <EmptyState surface={false} size="compact" icon={<GitCompare />} title={t("review.empty")} description={t("review.emptyHint")} />
        ) : (
          <>
            <div role="group" aria-label={t("review.columns")} className="flex flex-wrap gap-1.5">
              {comparison.columns.map((column, at) => (
                <button
                  key={column.newerId}
                  type="button"
                  aria-pressed={shown.includes(at)}
                  onClick={() => setFlipped(toggled(flipped, column.newerId))}
                  className={`min-h-8 cursor-pointer rounded-full px-3 text-xs font-semibold ${shown.includes(at) ? "bg-(--tapiz-selected) text-(--tapiz-selected-fg)" : "bg-(--tapiz-bg-surface-muted) text-txt-2 hover:bg-ink-300"}`}
                >
                  {column.name}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p role="status" className="text-sm font-semibold text-txt-1">{t("review.summary", { students: comparison.rows.length, different: differing.length })}</p>
              <Switch checked={onlyDifferent} onChange={setOnlyDifferent} label={t("review.onlyDifferent")} />
            </div>
            {shown.length === 0 ? (
              <EmptyState surface={false} size="inline" icon={<GitCompare />} title={t("review.pickColumn")} />
            ) : rows.length === 0 ? (
              <EmptyState surface={false} size="inline" icon={<Check />} title={t("review.allSame")} />
            ) : (
              <TransferReviewTable columns={shown.map((at) => ({ at, name: comparison.columns[at]!.name }))} rows={rows} />
            )}
          </>
        )}
      </div>
    </BaseModal>
  );
}
