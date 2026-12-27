import { Plus, Table } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { SheetSummary } from "../../../../shared/models/SheetSummary";

interface SheetTabsBarProps {
  sheets: SheetSummary[];
  activeSheetId: number | null;
  onSelectSheet: (id: number) => void;
  onNewSheet: () => void;
  onStartRename?: () => void;
}

/** The sheets of the subject along the bottom edge, where a spreadsheet keeps them. */
export function SheetTabsBar({ sheets, activeSheetId, onSelectSheet, onNewSheet, onStartRename }: SheetTabsBarProps) {
  const { t } = useNamespace("scoresheet");

  return (
    <nav aria-label={t("excel.sheets")} className="flex shrink-0 items-stretch gap-0.5 overflow-x-auto border-t border-(--tapiz-card-border) bg-(--tapiz-bg-soft) px-2">
      <button type="button" title={t("newSheet")} aria-label={t("newSheet")} onClick={onNewSheet} className="my-1 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-txt-2 hover:bg-(--tapiz-hover) hover:text-txt-1">
        <Plus size={15} />
      </button>
      {sheets.map((sheet) => {
        const active = sheet.id === activeSheetId;
        return (
          <button
            key={sheet.id}
            type="button"
            aria-current={active ? "page" : undefined}
            onClick={() => onSelectSheet(sheet.id)}
            onDoubleClick={active ? onStartRename : undefined}
            className={`flex h-9 max-w-96 shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3 text-xs ${
              active
                ? "border-(--tapiz-accent) bg-(--tapiz-bg-surface) font-semibold text-txt-1"
                : "border-transparent text-txt-3 hover:bg-(--tapiz-hover) hover:text-txt-1"
            }`}
          >
            <Table size={13} className="shrink-0" aria-hidden="true" />
            <span className="truncate">{sheet.name} · {sheet.academicYear}</span>
          </button>
        );
      })}
    </nav>
  );
}
