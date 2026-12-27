import { History } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { formatDateTime } from "../../../utils/date";
import type { StorageAuditLogEntry } from "../models/storageAdminModels";
import { StoragePanel } from "./StoragePanel";

interface StorageAuditListProps {
  entries: StorageAuditLogEntry[];
  loading: boolean;
  failed: boolean;
}

export function StorageAuditList({ entries, loading, failed }: StorageAuditListProps) {
  const { t } = useTranslation("storageAdmin");

  return (
    <StoragePanel
      title={t("audit.records")}
      icon={<History size={16} />}
      loading={loading}
      failed={failed}
      empty={entries.length === 0}
      emptyTitle={t("audit.empty")}
    >
      {entries.map((entry) => (
        <li key={entry.id} className="space-y-1 border-t border-(--tapiz-card-border) px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="font-mono text-xs font-semibold text-txt-1">{entry.action}</span>
            <time dateTime={entry.ts} className="text-xs tabular-nums text-txt-4">{formatDateTime(entry.ts)}</time>
          </div>
          <p className="text-xs text-txt-3 [overflow-wrap:anywhere]">{[entry.actor, entry.scope, entry.fileId].filter(Boolean).join(" · ")}</p>
        </li>
      ))}
    </StoragePanel>
  );
}
