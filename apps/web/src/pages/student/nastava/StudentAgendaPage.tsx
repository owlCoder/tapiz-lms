import { Button, Calendar, InfoBanner, RefreshCw, WarningTriangle } from "@tapizlabs/ui";
import { PageLoadingState } from "@/shared/components/ui/skeleton/PageLoadingState";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { AgendaList, useMyAgenda } from "@/features/agenda";
import { useNamespace } from "@/i18n/useNamespace";

export default function StudentAgendaPage() {
  const { t } = useNamespace("agenda");
  const { data, isLoading, isError, refetch } = useMyAgenda();
  return <div className="flex w-full flex-col gap-6 px-2 py-6" style={{ animation: "var(--animate-fade-in-up)" }}>
    <PageHeader icon={<Calendar size={18} />} title={t("title")} subtitle={t("subtitle")} aside={<InfoBanner text={t("info")} />} />
    {isLoading ? <PageLoadingState /> : isError ? <div className="flex items-center gap-3 rounded-xl border border-warn/30 bg-warn/4 p-4" role="alert"><WarningTriangle size={18} className="text-warn" /><span className="flex-1 text-sm text-txt-2">{t("loadError")}</span><Button size="sm" variant="secondary" icon={<RefreshCw size={14} />} onClick={() => void refetch()}>{t("retry")}</Button></div> : <AgendaList items={data?.items ?? []} />}
  </div>;
}
