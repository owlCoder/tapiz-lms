import { useTranslation } from "react-i18next";
import { Button, CheckSquare, UserCheck, X } from "@tapizlabs/ui";
import { SelectionBar } from "../../../../shared/components/ui/SelectionBar";

interface Props {
  selectedCount: number;
  loading: boolean;
  allSelected: boolean;
  onSelectAll: () => void;
  onApprove: () => void;
  onClear: () => void;
}

/** Shown above the pending list while at least one student is selected. */
export function BulkApprovalBar({ selectedCount, loading, allSelected, onSelectAll, onApprove, onClear }: Props) {
  const { t } = useTranslation("common");
  if (selectedCount === 0) return null;
  return (
    <SelectionBar label={t("bulkApproval.selected", { count: selectedCount })} className="border-t border-(--tapiz-card-border)">
      {!allSelected && (
        <Button variant="secondary" size="sm" icon={<CheckSquare size={15} />} onClick={onSelectAll} disabled={loading}>{t("bulkApproval.selectAll")}</Button>
      )}
      <Button variant="secondary" size="sm" icon={<X size={15} />} onClick={onClear} disabled={loading}>{t("bulkApproval.clear")}</Button>
      <Button variant="primary" size="sm" icon={<UserCheck size={15} />} loading={loading} onClick={onApprove}>
        {t("bulkApproval.approve", { count: selectedCount })}
      </Button>
    </SelectionBar>
  );
}
