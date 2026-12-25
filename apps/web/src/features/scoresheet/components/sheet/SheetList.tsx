import { useNamespace } from '../../../../i18n/useNamespace';
import { SheetSummary } from "../../../../shared/models/SheetSummary";
import { Button, Plus, SegmentedTabs, Surface, Table } from "@tapizlabs/ui";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";

interface SheetListProps {
  sheets: SheetSummary[];
  activeSheetId: number | null;
  onSelectSheet: (id: number) => void;
  onNewSheet: () => void;
  loading: boolean;
}

export function SheetList({ sheets, activeSheetId, onSelectSheet, onNewSheet, loading }: SheetListProps) {
  const { t } = useNamespace('scoresheet');
  if (loading) {
    return (
      <Surface padding="sm">
        <PageLoadingState size="compact" />
      </Surface>
    );
  }

  const items = sheets.map((sheet) => ({
    id: String(sheet.id),
    icon: <Table size={13} />,
    label: (
      <span className="flex items-center gap-1.5">
        <span>{sheet.name}</span>
        <span className="text-2xs font-normal text-txt-3">{sheet.academicYear}</span>
      </span>
    ),
  }));

  return (
    <Surface padding="sm" className="flex flex-wrap items-center justify-between gap-2">
      {items.length > 0 ? (
        <div className="min-w-0 overflow-x-auto">
          <SegmentedTabs
            items={items}
            activeId={activeSheetId === null ? "" : String(activeSheetId)}
            onChange={(id) => onSelectSheet(Number(id))}
          />
        </div>
      ) : <span />}
      <Button
        variant="primary"
        size="sm"
        icon={<Plus size={14} />}
        onClick={onNewSheet}
      >
        {t("newSheet")}
      </Button>
    </Surface>
  );
}
