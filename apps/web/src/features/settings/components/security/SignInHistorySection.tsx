import { Button, EmptyState, History, Laptop, RefreshCw, StatusBadge, WarningTriangle } from "@tapizlabs/ui";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useSignIns } from "../../hooks/useSignIns";
import { dateLocale } from "../../../../utils/date";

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
    return <PageLoadingState />;
  }

  if (signIns.length === 0) {
    return <EmptyState size="compact" surface={false} icon={<History size={20} />} title={t("signIns.empty")} description={t("signIns.emptyHint")} />;
  }

  return (
    <ul>
      {signIns.map((event) => (
        <li key={event.id} className="flex items-start gap-3 border-t border-(--tapiz-card-border) py-3 first:border-t-0">
          <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${event.isNewDevice ? "bg-warn/8 text-warn" : "bg-(--tapiz-bg-surface-muted) text-txt-2"}`}>
            {event.isNewDevice ? <WarningTriangle size={16} /> : <Laptop size={16} />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-txt-1">{event.device ?? t("signIns.unknownDevice")}</p>
            <p className="mt-0.5 text-xs text-txt-3">
              <span className="sr-only">{t("signIns.timeLabel")} </span>
              {formatDateTime(event.createdAt)}
              {event.ipPrefix ? <> · <span className="sr-only">{t("signIns.networkLabel")} </span>{event.ipPrefix}</> : null}
            </p>
          </div>
          {event.isNewDevice ? <StatusBadge variant="warning" label={t("signIns.newBadge")} /> : null}
        </li>
      ))}
    </ul>
  );
}
