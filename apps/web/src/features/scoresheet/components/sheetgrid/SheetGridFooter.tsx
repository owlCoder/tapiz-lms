// Footer row below the grid showing column totals or averages.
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
  return (
    <div className="px-4 py-2 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
      <span>
        {visibleRowsCount !== totalRowsCount
          ? `${visibleRowsCount} / ${totalRowsCount} redova`
          : `${totalRowsCount} redova`}
        {" · "}{visibleColsCount} kolona
        {hiddenCount > 0 ? ` (${hiddenCount} skriveno)` : ""}
      </span>
      <span>Dupli klik na ćeliju za izmenu</span>
    </div>
  );
}
