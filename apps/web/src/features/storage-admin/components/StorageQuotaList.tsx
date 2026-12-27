import { ActionMenu, Edit, Ellipsis, HardDrive, Trash } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import { formatBytes, type StorageQuotaDto } from "../models/storageAdminModels";
import { StoragePanel } from "./StoragePanel";
import { UsageRow } from "./UsageRow";

interface StorageQuotaListProps {
  quotas: StorageQuotaDto[];
  loading: boolean;
  failed: boolean;
  /** The button that adds one. */
  action?: ReactNode;
  onEdit: (quota: StorageQuotaDto) => void;
  onRemove: (quota: StorageQuotaDto) => void;
}

export function StorageQuotaList({ quotas, loading, failed, action, onEdit, onRemove }: StorageQuotaListProps) {
  const { t } = useTranslation("storageAdmin");

  return (
    <StoragePanel
      title={t("quotas.listSection")}
      icon={<HardDrive size={16} />}
      count={quotas.length}
      help="quotas"
      action={action}
      loading={loading}
      failed={failed}
      empty={quotas.length === 0}
      emptyTitle={t("quotas.empty")}
      emptyHint={t("quotas.emptyHint")}
    >
      {quotas.map((quota) => (
        <UsageRow
          key={quota.scope}
          title={quota.scope}
          value={`${quota.usage ? formatBytes(quota.usage.usedBytes) : "-"} / ${formatBytes(quota.limitBytes)}`}
          percent={quota.usage?.usedPct}
          warnAt={quota.softThresholdPct}
          detail={t("quotas.rowDetail", { pct: quota.softThresholdPct, name: quota.setBy })}
          action={
            <ActionMenu
              buttonIconOnly
              buttonVariant="ghost"
              icon={<Ellipsis size={16} />}
              label={t("shared.actionsFor", { name: quota.scope })}
              items={[
                { key: "edit", label: t("shared.edit"), icon: <Edit size={14} />, onSelect: () => onEdit(quota) },
                { key: "remove", label: t("shared.remove"), icon: <Trash size={14} />, danger: true, onSelect: () => onRemove(quota) },
              ]}
            />
          }
        />
      ))}
    </StoragePanel>
  );
}
