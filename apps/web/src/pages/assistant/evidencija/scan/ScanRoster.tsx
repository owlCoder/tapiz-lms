import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Check, FormError } from "@tapizlabs/ui";
import { attendanceService } from "@tapizlabs/sdk/attendance";
import { qk } from "../../../../shared/queryKeys";
import { dateLocale } from "../../../../utils/date";
import { useApiError } from "../../../../shared/hooks/useApiError";

export interface RecordedScan { receivedAt?: number; student: { id: number; firstName: string; lastName: string; indexNumber?: number; enrollmentYear?: number; smer?: string }; recordedAt: string }
interface Props { sessionId: number | null; recent: RecordedScan[] }

export function ScanRoster({ sessionId, recent }: Props) {
  const { t } = useTranslation("attendance");
  const { resolveApiError } = useApiError();
  const query = useQuery({ queryKey: qk.attendanceSessionRoster(sessionId!),
    queryFn: async () => { const startedAt = Date.now(); const response = await attendanceService.getSessionRoster(sessionId!); return { rows: response.data, startedAt }; },
    enabled: sessionId !== null, staleTime: 0, refetchInterval: 10_000 });
  const rows = useMemo(() => {
    const byId = new Map<number, RecordedScan>(recent.filter(row => (row.receivedAt ?? Infinity) >= (query.data?.startedAt ?? 0)).map(row => [row.student.id, row]));
    for (const row of query.data?.rows ?? []) byId.set(row.student.id, row);
    return [...byId.values()].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
  }, [recent, query.data]);
  return <section className="mt-5 min-h-0 flex-1 space-y-3" aria-live="polite">
    <div className="flex items-center justify-between gap-3">
      <h3 className="text-sm font-semibold text-txt-1">{t("scanStudents.page.rosterTitle")}</h3>
      <span className="text-xs tabular-nums text-txt-3">{t("scanStudents.page.scannedCount", { count: rows.length })}</span>
    </div>
    <FormError message={query.error ? resolveApiError(query.error, t("scanStudents.page.rosterError")) : null} />
    {query.isLoading ? <p className="text-sm text-txt-3">{t("scanStudents.page.rosterLoading")}</p> : !rows.length && !query.error ?
      <p className="text-sm text-txt-3">{t("scanStudents.page.feedEmpty")}</p> :
      <ul className="max-h-96 space-y-2 overflow-y-auto">
        {rows.map(row => <li key={row.student.id} className="flex items-center gap-3 rounded-xl border border-border/55 bg-ink-100/38 px-3 py-2.5 text-sm">
          <Check size={16} className="shrink-0 text-good" />
          <div className="min-w-0 flex-1"><p className="font-medium text-txt-1">{row.student.firstName} {row.student.lastName}</p>
            {row.student.indexNumber !== undefined && <p className="text-xs text-txt-3">{row.student.smer} {row.student.indexNumber}/{row.student.enrollmentYear}</p>}
          </div>
          <time className="text-xs tabular-nums text-txt-3" dateTime={row.recordedAt}>{new Date(row.recordedAt).toLocaleTimeString(dateLocale(), {hour:"2-digit",minute:"2-digit"})}</time>
        </li>)}
      </ul>}
  </section>;
}
