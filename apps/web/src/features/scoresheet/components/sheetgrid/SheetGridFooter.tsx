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
    <div className="px-4 py-2 border-t border-border flex items-center justify-between text-xs text-txt-3">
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
