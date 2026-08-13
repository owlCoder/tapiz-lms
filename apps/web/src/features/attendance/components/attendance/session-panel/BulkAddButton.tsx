// Button that marks all students in the current view as present at once.
import { useTranslation } from "react-i18next";
import { Plus } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { Tooltip } from "@tapizlabs/ui";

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
        size="sm"
        icon={<Plus size={16} />}
        onClick={onAddAll}
        loading={isLoading}
      >
        {t("panel.bulkAdd", { count })}
      </Button>
    </Tooltip>
  );
}

