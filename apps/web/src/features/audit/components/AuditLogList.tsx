import type { ReactNode } from "react";
import { EmptyState, History, Panel } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { formatDateLong } from "../../../utils/date";
import type { AuditLogEntry } from "../models/auditModels";
import { AuditLogRow } from "./AuditLogRow";

interface AuditLogListProps {
  entries: AuditLogEntry[];
  /** Records on every page, not only the ones shown. */
  total?: number;
  isLoading: boolean;
  /** Choices that narrow the records, across the top of the list. */
  filters?: ReactNode;
}

export function AuditLogList({ entries, total = entries.length, isLoading, filters }: AuditLogListProps) {
  const { t } = useTranslation("audit");

  const days = new Map<string, AuditLogEntry[]>();
  for (const entry of entries) {
    const day = formatDateLong(entry.createdAt);
    days.set(day, [...(days.get(day) ?? []), entry]);
  }

  return (
    <div data-help="table" className="@container min-w-0">
      <Panel title={t("records")} icon={<History size={16} />} count={total}>
        {filters ? (
          <div data-help="filters" className="flex flex-wrap gap-2 border-t border-(--tapiz-card-border) p-3 *:w-full sm:*:w-60">{filters}</div>
        ) : null}
        {isLoading ? (
          <div className="border-t border-(--tapiz-card-border)">
            <PageLoadingState size="compact" />
          </div>
        ) : entries.length === 0 ? (
          <div className="border-t border-(--tapiz-card-border)">
            <EmptyState surface={false} size="compact" icon={<History size={20} />} title={t("empty")} description={t("emptyHint")} />
          </div>
        ) : (
          [...days].map(([day, records]) => (
            <section key={day}>
              <h3 className="border-t border-(--tapiz-card-border) bg-(--tapiz-bg-surface-muted) px-4 py-1.5 text-xs font-bold text-txt-2 tabular-nums">{day}</h3>
              <ul>
                {records.map((entry) => (
                  <AuditLogRow key={entry.id} entry={entry} />
                ))}
              </ul>
            </section>
          ))
        )}
      </Panel>
    </div>
  );
}
