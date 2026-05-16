// Button that marks all students in the current view as present at once.
import { Plus } from "../../../../../components/icons";
import { Button } from "../../../../../components/ui/forms/Button";
import { Spinner } from "../../../../../components/ui/feedback/Spinner";
import { Tooltip } from "../../../../../components/ui/Tooltip";

interface BulkAddButtonProps {
  count: number;
  onAddAll: () => void;
  isLoading: boolean;
}

export function BulkAddButton({ count, onAddAll, isLoading }: BulkAddButtonProps) {
  if (count === 0) return null;
  return (
    <Tooltip text={`Upisuje prisustvo za svih ${count} odsutnih studenata odjednom`} position="top">
      <Button
        variant="primary"
        onClick={onAddAll}
        disabled={isLoading}
        className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
      >
        {isLoading ? <Spinner color="border-black" /> : <Plus size={16} />}
        <span>Upis ({count})</span>
      </Button>
    </Tooltip>
  );
}