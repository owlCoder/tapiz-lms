import { useTranslation } from "react-i18next";

interface SheetGridFooterProps {
  visibleRowsCount: number;
  totalRowsCount: number;
  visibleColsCount: number;
  hiddenCount: number;
  /** Figures of the column the selected cell is in. */
  column?: { average: number; count: number; sum: number } | null;
}

const round = (value: number) => value.toFixed(2).replace(/\.?0+$/, "");

/** The status bar: what is shown on the left, figures of the selected column on the right. */
export function SheetGridFooter({ visibleRowsCount, totalRowsCount, visibleColsCount, hiddenCount, column }: SheetGridFooterProps) {
  const { t } = useTranslation("scoresheet");
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-t border-(--tapiz-card-border) bg-(--tapiz-bg-surface) px-3 py-1.5 text-xs text-txt-3">
      <span className="font-semibold text-txt-2">{t("excel.ready")}</span>
      <span>
        {visibleRowsCount !== totalRowsCount
          ? t("grid.footerRowsFiltered", { visible: visibleRowsCount, total: totalRowsCount })
          : t("grid.footerRows", { count: totalRowsCount })}
        {" · "}{t("grid.footerCols", { count: visibleColsCount })}
        {hiddenCount > 0 ? ` ${t("grid.footerHidden", { count: hiddenCount })}` : ""}
      </span>
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap max-sm:hidden">
        <span className="size-1.5 rounded-full bg-good" aria-hidden="true" />
        {t("toolbar.transferredPoints")}
      </span>
      {column ? (
        <dl className="ml-auto flex gap-4 tabular-nums">
          {([["excel.average", column.average], ["excel.count", column.count], ["excel.sum", column.sum]] as const).map(([key, value]) => (
            <div key={key} className="flex gap-1">
              <dt>{t(key)}:</dt>
              <dd className="font-semibold text-txt-1">{round(value)}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <span className="ml-auto max-lg:hidden">{t("toolbar.doubleClickHint")} · {t("toolbar.shiftEnterHint")}</span>
      )}
    </div>
  );
}
