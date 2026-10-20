import { useTranslation } from "react-i18next";
import { Button, UserCheck } from "@tapizlabs/ui";

interface Props {
  selectedCount: number;
  loading: boolean;
  onApprove: () => void;
  onClear: () => void;
}

/** Shown above the pending list while at least one student is selected. */
export function BulkApprovalBar({ selectedCount, loading, onApprove, onClear }: Props) {
  const { t } = useTranslation("common");
  if (selectedCount === 0) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 bg-surface-muted px-4 py-2.5" role="status">
      <span className="text-sm font-semibold text-txt-1">{t("bulkApproval.selected", { count: selectedCount })}</span>
      <div className="flex items-center gap-2">
        <Button variant="secondary" size="sm" onClick={onClear} disabled={loading}>{t("bulkApproval.clear")}</Button>
        <Button variant="primary" size="sm" icon={<UserCheck size={14} />} loading={loading} onClick={onApprove}>
          {t("bulkApproval.approve", { count: selectedCount })}
        </Button>
      </div>
    </div>
  );
}
