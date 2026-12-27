import { useTranslation } from "react-i18next";
import { formatTime } from "../../../utils/date";
import type { AuditLogEntry } from "../models/auditModels";
import { auditTone } from "../models/auditTone";

/** One change on one line: when, what happened, who did it and to what. */
export function AuditLogRow({ entry }: { entry: AuditLogEntry }) {
  const { t } = useTranslation("audit");
  const actor = `${t(`common:roles.${entry.actorRole}`, { defaultValue: entry.actorRole })} #${entry.actorId}`;
  const kind = entry.entityType ? t(`entities.${entry.entityType}`, { defaultValue: entry.entityType.replace(/_/g, " ") }) : null;
  const record = kind ? `${kind}${entry.entityId ? ` #${entry.entityId}` : ""}` : null;

  return (
    <li className="grid grid-cols-[2.75rem_0.5rem_minmax(0,1fr)] items-baseline gap-x-3 border-t border-(--tapiz-card-border) px-4 py-2.5 wrap-anywhere @3xl:grid-cols-[3.5rem_0.5rem_minmax(0,1fr)_minmax(0,14rem)_minmax(0,1fr)]">
      <time dateTime={entry.createdAt} className="text-xs tabular-nums text-txt-3">{formatTime(entry.createdAt)}</time>
      <span aria-hidden="true" className={`size-2 self-center rounded-full ${auditTone(entry.action)}`} />
      {/* Old records can carry actions that no longer exist; those show as written. */}
      <span className="text-sm font-semibold text-txt-1">{t(`actions.${entry.action}`, { defaultValue: entry.action.replace(/_/g, " ") })}</span>
      <span className="col-start-3 text-xs text-txt-3 @3xl:col-start-auto @3xl:text-sm @3xl:text-txt-2">{actor}</span>
      <span className="col-start-3 text-xs text-txt-3 @3xl:col-start-auto @3xl:text-sm">{[record, entry.meta].filter(Boolean).join(" · ")}</span>
    </li>
  );
}
