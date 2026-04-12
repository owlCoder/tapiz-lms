import { Spinner, Plus } from "../../icons";

interface BulkAddButtonProps {
  count: number;
  onAddAll: () => void;
  isLoading: boolean;
}

export function BulkAddButton({ count, onAddAll, isLoading }: BulkAddButtonProps) {
  if (count === 0) return null;
  return (
    <div className="p-2">
      <button
        onClick={onAddAll}
        disabled={isLoading}
        className="flex items-center gap-1.5 text-xs font-medium bg-primary-700 text-white hover:bg-primary-800 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
      >
        {isLoading ? <Spinner size={12} /> : <Plus size={12} />}
        <span>Dodaj prisustvo svima ({count})</span>
      </button>
    </div>
  );
}