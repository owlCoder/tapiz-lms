// Button that marks all students in the current view as present at once.
import { useTranslation } from "react-i18next";
import { Plus } from "../../../../../shared/components/icons";
import { Button } from "../../../../../shared/components/ui/forms/Button";
import { Spinner } from "../../../../../shared/components/ui/feedback/Spinner";
import { Tooltip } from "../../../../../shared/components/ui/Tooltip";

interface BulkAddButtonProps {
  count: number;
  onAddAll: () => void;
  isLoading: boolean;
}

export function BulkAddButton({ count, onAddAll, isLoading }: BulkAddButtonProps) {
  const { t } = useTranslation("attendance");
  if (count === 0) return null;
  return (
    <Tooltip text={t("panel.bulkAddTooltip", { count })} position="top">
      <Button
        variant="primary"
        onClick={onAddAll}
        disabled={isLoading}
        className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
      >
        {isLoading ? <Spinner color="border-black" /> : <Plus size={16} />}
        <span>{t("panel.bulkAdd", { count })}</span>
      </Button>
    </Tooltip>
  );
}