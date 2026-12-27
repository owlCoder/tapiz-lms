import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState, FormError, UserCheck } from "@tapizlabs/ui";
import { useSessionRoster } from "../../hooks/useAttendanceQueries";
import { dateLocale } from "../../../../utils/date";
import { useApiError } from "../../../../shared/hooks/useApiError";

export interface RecordedScan { receivedAt?: number; student: { id: number; firstName: string; lastName: string; indexNumber?: number; enrollmentYear?: number; smer?: string }; recordedAt: string }
interface Props { sessionId: number | null; recent: RecordedScan[] }

/** Who is recorded in the session, newest first; the count is the number people look for. */
export function ArrivalsList({ sessionId, recent }: Props) {
  const { t } = useTranslation("attendance");
  const { resolveApiError } = useApiError();
  const query = useSessionRoster(sessionId);
  const rows = useMemo(() => {
    const byId = new Map<number, RecordedScan>(recent.filter(row => (row.receivedAt ?? Infinity) >= (query.data?.startedAt ?? 0)).map(row => [row.student.id, row]));
    for (const row of query.data?.rows ?? []) byId.set(row.student.id, row);
    return [...byId.values()].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
  }, [recent, query.data]);

  return <section aria-live="polite" className="flex min-h-0 flex-1 flex-col">
    <header className="flex items-baseline gap-3 px-4 py-3">
      <span className="font-mono text-4xl font-bold leading-none tabular-nums text-txt-1">{rows.length}</span>
      <h2 className="text-sm font-semibold text-txt-3">{t("checkIn.arrived")}</h2>
    </header>
    <FormError message={query.error ? resolveApiError(query.error, t("scanStudents.page.rosterError")) : null} />
    {query.isLoading ? <p className="px-4 pb-4 text-sm text-txt-3">{t("scanStudents.page.rosterLoading")}</p> : !rows.length && !query.error ?
      <EmptyState size="compact" surface={false} icon={<UserCheck />} title={t("scanStudents.page.feedEmpty")} description={t("checkIn.arrivedHint")} /> :
      <ul className="min-h-0 flex-1 overflow-y-auto">
        {rows.map(row => <li key={row.student.id} className="flex items-center gap-3 border-t border-(--tapiz-card-border) px-4 py-2.5 text-sm">
          <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-(--tapiz-bg-surface-muted) text-2xs font-bold text-txt-2">{row.student.firstName[0]}{row.student.lastName[0]}</span>
          <div className="min-w-0 flex-1"><p className="truncate font-semibold text-txt-1">{row.student.firstName} {row.student.lastName}</p>
            {row.student.indexNumber !== undefined && <p className="text-xs text-txt-3">{row.student.smer} {row.student.indexNumber}/{row.student.enrollmentYear}</p>}
          </div>
          <time className="font-mono text-xs tabular-nums text-txt-3" dateTime={row.recordedAt}>{new Date(row.recordedAt).toLocaleTimeString(dateLocale(), {hour:"2-digit",minute:"2-digit"})}</time>
        </li>)}
      </ul>}
  </section>;
}
