import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { DataTable, Progress, Button, Edit, Trash, type Column } from "@tapizlabs/ui";
import type { StorageQuotaDto } from "../models/storageAdminModels";
import { formatBytes } from "../models/storageAdminModels";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { TableEmptyState } from "../../../shared/components/shared/TableEmptyState";

interface Props {
  quotas: StorageQuotaDto[];
  isLoading: boolean;
  onEdit: (quota: StorageQuotaDto) => void;
  onRemove: (quota: StorageQuotaDto) => void;
}

function usageTone(usedPct: number, softThresholdPct: number): "accent" | "warning" | "danger" {
  if (usedPct >= 100) return "danger";
  if (usedPct >= softThresholdPct) return "warning";
  return "accent";
}

export function StorageQuotasTable({ quotas, isLoading, onEdit, onRemove }: Props) {
  const { t } = useTranslation("storageAdmin");

  const columns = useMemo<Column<StorageQuotaDto>[]>(
    () => [
      {
        id: "scope",
        header: t("quotas.columns.scope"),
        className: "font-mono",
        cell: (q) => <span className="text-txt-1">{q.scope}</span>,
      },
      {
        id: "usage",
        header: t("quotas.columns.usage"),
        cell: (q) => {
          if (!q.usage) return <span className="text-txt-4">-</span>;
          const label = `${formatBytes(q.usage.usedBytes)} / ${formatBytes(q.limitBytes)} · ${Math.round(q.usage.usedPct)}%`;
          return (
            <div className="min-w-[180px]">
              <Progress
                value={q.usage.usedPct}
                max={100}
                tone={usageTone(q.usage.usedPct, q.softThresholdPct)}
              />
              <div className="mt-1 text-2xs text-txt-4">{label}</div>
            </div>
          );
        },
      },
      {
        id: "softThreshold",
        header: t("quotas.columns.softThreshold"),
        cell: (q) => <span className="text-txt-3">{q.softThresholdPct}%</span>,
      },
      {
        id: "setBy",
        header: t("quotas.columns.setBy"),
        cell: (q) => <span className="text-txt-4">{q.setBy}</span>,
      },
    ],
    [t],
  );

  if (isLoading) return <PageLoadingState />;

  return (
    <DataTable
      data={quotas}
      columns={columns}
      rowKey={(q) => q.scope}
      emptyState={<TableEmptyState surface={false} size="compact" glyph="billing" message={t("quotas.empty")} />}
      rowActions={(q) => (
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="sm" icon={<Edit size={13} />} onClick={() => onEdit(q)}>
            {t("shared.edit")}
          </Button>
          <Button variant="ghost" size="sm" icon={<Trash size={13} />} onClick={() => onRemove(q)}>
            {t("shared.remove")}
          </Button>
        </div>
      )}
    />
  );
}
