import { useTranslation } from "react-i18next";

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
    <div className="flex items-center justify-between border-t border-border/55 bg-ink-200/38 px-4 py-2.5 text-xs text-txt-3">
      <span>
        {visibleRowsCount !== totalRowsCount
          ? t("grid.footerRowsFiltered", { visible: visibleRowsCount, total: totalRowsCount })
          : t("grid.footerRows", { count: totalRowsCount })}
        {" · "}{t("grid.footerCols", { count: visibleColsCount })}
        {hiddenCount > 0 ? ` ${t("grid.footerHidden", { count: hiddenCount })}` : ""}
      </span>
      <span>{t("toolbar.doubleClickHint")}</span>
    </div>
  );
}
