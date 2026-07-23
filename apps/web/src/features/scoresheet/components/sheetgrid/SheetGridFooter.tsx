import { useTranslation } from "react-i18next";
import { Info } from "@tapizlabs/ui";

interface SheetGridFooterProps {
  visibleRowsCount: number;
  totalRowsCount: number;
  visibleColsCount: number;
  hiddenCount: number;
}

export function SheetGridFooter({
  visibleRowsCount,
  totalRowsCount,
  visibleColsCount,
  hiddenCount,
}: SheetGridFooterProps) {
  const { t } = useTranslation("scoresheet");
  return (
    <div className="flex flex-col gap-1.5 border-t border-border/55 bg-ink-200/38 px-4 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-3">
      <span className="text-txt-3">
        {visibleRowsCount !== totalRowsCount
          ? t("grid.footerRowsFiltered", { visible: visibleRowsCount, total: totalRowsCount })
          : t("grid.footerRows", { count: totalRowsCount })}
        {" · "}{t("grid.footerCols", { count: visibleColsCount })}
        {hiddenCount > 0 ? ` ${t("grid.footerHidden", { count: hiddenCount })}` : ""}
        {" · "}{t("toolbar.doubleClickHint")}
      </span>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-txt-3">
        <span className="inline-flex items-center gap-1.5">
          <Info size={12} className="shrink-0 text-txt-4" />
          {t("toolbar.shiftEnterHint")}
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-good" />
          {t("toolbar.transferredPoints")}
        </span>
      </div>
    </div>
  );
}
