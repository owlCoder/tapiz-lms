import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { DataTable, type Column } from "../../../shared/components/ui/table";
import type { AuditLogEntry } from "../models/auditModels";
import { AuditActionBadge } from "./AuditActionBadge";

interface Props {
  entries: AuditLogEntry[];
  isLoading: boolean;
}

function formatDate(createdAt: string): string {
  const date = new Date(createdAt);
  const dateStr = date.toLocaleDateString();
  const timeStr = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return `${dateStr} ${timeStr}`;
}

export function AuditLogTable({ entries, isLoading }: Props) {
  const { t } = useTranslation("audit");
  const { t: tCommon } = useTranslation("common");

  const columns = useMemo<Column<AuditLogEntry>[]>(
    () => [
      {
        id: "time",
        header: t("columns.time"),
        className: "whitespace-nowrap font-mono",
        cell: (entry) => <span className="text-txt-4">{formatDate(entry.createdAt)}</span>,
      },
      {
        id: "action",
        header: t("columns.action"),
        cell: (entry) => <AuditActionBadge action={entry.action} />,
      },
      {
        id: "actor",
        header: t("columns.actor"),
        cell: (entry) => (
          <span className="text-txt-3">
            {entry.actorId}{" "}
            <span className="text-txt-4">
              ({tCommon(`roles.${entry.actorRole}`, { defaultValue: entry.actorRole })})
            </span>
          </span>
        ),
      },
      {
        id: "entity",
        header: t("columns.entity"),
        className: "font-mono",
        cell: (entry) => (
          <span className="text-txt-4">
            {entry.entityType ?? "—"}
            {entry.entityId ? ` #${entry.entityId}` : ""}
          </span>
        ),
      },
      {
        id: "meta",
        header: t("columns.meta"),
        className: "max-w-[200px] truncate",
        cell: (entry) => <span className="text-txt-4">{entry.meta ?? "—"}</span>,
      },
    ],
    [t, tCommon],
  );

  return (
    <DataTable
      data={entries}
      columns={columns}
      rowKey={(entry) => String(entry.id)}
      isLoading={isLoading}
      loadingRows={10}
      emptyState={t("empty")}
    />
  );
}
