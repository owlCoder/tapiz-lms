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
          ? `${visibleRowsCount} / ${totalRowsCount} redova`
          : `${totalRowsCount} redova`}
        {" · "}{visibleColsCount} kolona
        {hiddenCount > 0 ? ` (${hiddenCount} skriveno)` : ""}
      </span>
      <span>{t("toolbar.doubleClickHint")}</span>
    </div>
  );
}
