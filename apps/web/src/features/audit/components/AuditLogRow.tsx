import { useTranslation } from "react-i18next";
import type { AuditLogEntry } from "../models/auditModels";
import { AuditActionBadge } from "./AuditActionBadge";

interface Props {
  entry: AuditLogEntry;
}

export function AuditLogRow({ entry }: Props) {
  const { t } = useTranslation("common");
  const role = t(`roles.${entry.actorRole}`, { defaultValue: entry.actorRole });
  const date = new Date(entry.createdAt);
  const dateStr = date.toLocaleDateString();
  const timeStr = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <tr className="border-b border-border hover:bg-ink-300/30 transition-colors">
      <td className="px-3 py-2 text-xs font-mono text-txt-4 whitespace-nowrap">
        {dateStr} {timeStr}
      </td>
      <td className="px-3 py-2">
        <AuditActionBadge action={entry.action} />
      </td>
      <td className="px-3 py-2 text-xs text-txt-3">
        {entry.actorId} <span className="text-txt-4">({role})</span>
      </td>
      <td className="px-3 py-2 text-xs text-txt-4 font-mono">
        {entry.entityType ?? "—"}{entry.entityId ? ` #${entry.entityId}` : ""}
      </td>
      <td className="px-3 py-2 text-xs text-txt-4 max-w-[200px] truncate">
        {entry.meta ?? "—"}
      </td>
    </tr>
  );
}
