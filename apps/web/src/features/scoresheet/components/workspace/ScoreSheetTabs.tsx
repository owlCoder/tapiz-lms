import { Button, Plus, SegmentedTabs, Table } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { SheetSummary } from "../../../../shared/models/SheetSummary";

interface ScoreSheetTabsProps {
  sheets: SheetSummary[];
  activeSheetId: number | null;
  onSelectSheet: (id: number) => void;
  onNewSheet: () => void;
  /** Double-click on the active tab renames it, as in spreadsheet apps. */
  onRenameActive?: () => void;
}

export function ScoreSheetTabs({ sheets, activeSheetId, onSelectSheet, onNewSheet, onRenameActive }: ScoreSheetTabsProps) {
  const { t } = useNamespace("scoresheet");
  const items = sheets.map((sheet) => ({
    id: String(sheet.id),
    icon: <Table size={13} />,
    label: (
      <span
        className="flex items-center gap-1.5"
        onDoubleClick={sheet.id === activeSheetId ? onRenameActive : undefined}
        title={sheet.id === activeSheetId && onRenameActive ? t("workspace.renameHint") : undefined}
      >
        <span>{sheet.name}</span>
        <span className="text-2xs font-normal text-txt-3">{sheet.academicYear}</span>
      </span>
    ),
  }));

  return (
    <footer className="scoresheet-sheet-tabs flex shrink-0 items-center gap-2 border-t border-border/55 bg-ink-100 px-3 py-1.5">
      <Button variant="ghost" size="xs" iconOnly icon={<Plus size={13} />} title={t("newSheet")} onClick={onNewSheet} />
      <div className="min-w-0 flex-1 overflow-x-auto">
        <SegmentedTabs
          items={items}
          activeId={activeSheetId === null ? "" : String(activeSheetId)}
          onChange={(id) => onSelectSheet(Number(id))}
        />
      </div>
    </footer>
  );
}
