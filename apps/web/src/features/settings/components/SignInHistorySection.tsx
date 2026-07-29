import { Button, Clock, History, Laptop, RefreshCw, Shield, Skeleton, WarningTriangle } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { useSignIns } from "../hooks/useSignIns";
import { dateLocale } from "../../../utils/date";

export function SignInHistorySection() {
  const { t } = useNamespace("dashboard");
  const { signIns, loading, error, retry } = useSignIns();
  const formatDateTime = (iso: string) =>
    new Date(iso).toLocaleString(dateLocale(), {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  if (error) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-warn/30 bg-warn/4 px-4 py-4" role="alert">
        <WarningTriangle size={18} className="shrink-0 text-warn" />
        <span className="min-w-0 flex-1 text-sm text-txt-2">{t("signIns.error")}</span>
        <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} onClick={() => void retry()}>
          {t("signIns.retry")}
        </Button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-2" aria-busy="true">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
      </div>
    );
  }

  if (!loading && signIns.length === 0) {
    return (
      <div className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-border-hi bg-ink-000/35 px-6 text-center">
        <History size={22} className="mb-3 text-primary-300" />
        <p className="text-sm text-txt-2">{t("signIns.empty")}</p>
      </div>
    );
  }

  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {signIns.map((event) => (
        <li key={event.id} className="rounded-2xl border border-border-hi bg-ink-000/40 p-4">
          <div className="flex items-start gap-3">
          <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${event.isNewDevice ? "bg-warn/8 text-warn" : "bg-primary-300/9 text-primary-300"}`}>
            {event.isNewDevice ? <WarningTriangle size={16} /> : <Laptop size={16} />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-txt-1">
              {event.device ?? t("signIns.unknownDevice")}
            </span>
            <span className="mt-1 block text-xs-plus text-txt-2">{event.isNewDevice ? t("signIns.newBadge") : t("signIns.recognizedDevice")}</span>
          </span>
          {event.isNewDevice ? (
            <span className="shrink-0 rounded-full border border-warn/25 bg-warn/7 px-2.5 py-1 text-xs font-semibold text-warn">
              {t("signIns.newBadge")}
            </span>
          ) : null}
          </div>
          <dl className="mt-4 grid gap-2 border-t border-border/70 pt-3 text-xs text-txt-2">
            <div className="flex items-center gap-2">
              <Clock size={13} className="shrink-0 text-txt-3" />
              <dt className="sr-only">{t("signIns.timeLabel")}</dt>
              <dd>{formatDateTime(event.createdAt)}</dd>
            </div>
            {event.ipPrefix ? (
              <div className="flex items-center gap-2">
                <Shield size={13} className="shrink-0 text-txt-3" />
                <dt className="sr-only">{t("signIns.networkLabel")}</dt>
                <dd>{event.ipPrefix}</dd>
              </div>
            ) : null}
          </dl>
        </li>
      ))}
    </ul>
  );
}
