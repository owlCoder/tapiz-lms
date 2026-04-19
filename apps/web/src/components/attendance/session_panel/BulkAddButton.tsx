// Button that marks all students in the current view as present at once.
import { Plus } from "../../icons";
import { Button } from "../../ui/forms/Button";

interface BulkAddButtonProps {
  count: number;
  onAddAll: () => void;
  isLoading: boolean;
}

export function BulkAddButton({ count, onAddAll, isLoading }: BulkAddButtonProps) {
  if (count === 0) return null;
  return (
    <div className="p-2">
      <Button
        variant="success"
        onClick={onAddAll}
        disabled={isLoading}
        className="flex items-center gap-1.5 text-xs font-medium  px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
      >
        {<Plus size={16} className={isLoading ? "animate-spin" : ""} />}
        <span>Upis prisustva za {count} studenata</span>
      </Button>
    </div>
  );
}
