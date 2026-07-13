import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { DataTable, type Column } from "@tapizlabs/ui";
import type { StorageAuditLogEntry } from "../models/storageAdminModels";

interface Props {
  entries: StorageAuditLogEntry[];
  isLoading: boolean;
}

function formatDate(ts: string): string {
  const date = new Date(ts);
  const dateStr = date.toLocaleDateString();
  const timeStr = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return `${dateStr} ${timeStr}`;
}

export function StorageAuditTable({ entries, isLoading }: Props) {
  const { t } = useTranslation("storageAdmin");

  const columns = useMemo<Column<StorageAuditLogEntry>[]>(
    () => [
      { id: "ts", header: t("audit.columns.time"), className: "whitespace-nowrap", cell: (e) => <span className="text-txt-4">{formatDate(e.ts)}</span> },
      { id: "action", header: t("audit.columns.action"), cell: (e) => <span className="text-txt-2 font-mono text-xs">{e.action}</span> },
      { id: "actor", header: t("audit.columns.actor"), cell: (e) => <span className="text-txt-3">{e.actor}</span> },
      { id: "scope", header: t("audit.columns.scope"), className: "font-mono", cell: (e) => <span className="text-txt-4">{e.scope ?? "—"}</span> },
      { id: "fileId", header: t("audit.columns.fileId"), className: "font-mono", cell: (e) => <span className="text-txt-4">{e.fileId ?? "—"}</span> },
    ],
    [t],
  );

  return (
    <DataTable
      data={entries}
      columns={columns}
      rowKey={(e) => String(e.id)}
      isLoading={isLoading}
      loadingRows={10}
      emptyState={t("audit.empty")}
    />
  );
}
