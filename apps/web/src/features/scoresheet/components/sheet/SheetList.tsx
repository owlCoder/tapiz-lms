import { useNamespace } from '../../../../i18n/useNamespace';
import { SheetSummary } from "../../../../shared/models/SheetSummary";
import { Table, X, Plus } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";

interface SheetListProps {
  sheets: SheetSummary[];
  activeSheetId: number | null;
  onSelectSheet: (id: number) => void;
  onDeleteSheet: (id: number) => void;
  onNewSheet: () => void;
  loading: boolean;
}

export function SheetList({ sheets, activeSheetId, onSelectSheet, onDeleteSheet, onNewSheet, loading }: SheetListProps) {
  const { t } = useNamespace('scoresheet');
  if (loading) {
    return (
      <div className="flex gap-2">
        {[0, 1, 2].map((i) => <Skeleton key={i} className="h-8 w-24 rounded-lg" />)}
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      {sheets.map((s) => (
        <div key={s.id}
          className={`group flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap cursor-pointer transition-all border ${
            activeSheetId === s.id
              ? "bg-white border-gray-200 text-gray-900 shadow-sm"
              : "border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-100"
          }`}
          onClick={() => onSelectSheet(s.id)}
        >
          <Table size={13} />{s.name}
          <span className="text-[10px] text-gray-400">{s.academicYear}</span>
          <button
            onClick={(e) => { e.stopPropagation(); onDeleteSheet(s.id); }}
            className="hidden group-hover:flex w-4 h-4 items-center justify-center rounded text-gray-400 hover:text-red-500 hover:bg-red-50"
          >
            <X size={10} />
          </button>
        </div>
      ))}
      <Button variant="primary" onClick={onNewSheet}><Plus size={14} />{t("scoresheet.newSheet")}</Button>
    </div>
  );
}
