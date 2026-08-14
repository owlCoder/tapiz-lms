import { useTranslation } from "react-i18next";
import { useIntegrationCatalog } from "../../features/integrationCatalog";
import { useNamespace } from "../../i18n/useNamespace";
import { ThemedPageHeader as PageHeader } from "../../shared/components/ui/ThemedPageHeader";
import { PageLoadingState } from "../../shared/components/ui/skeleton/PageLoadingState";
import { CalendarMonth, Database, EmptyState, FileText, HardDrive, Info, InfoBanner, Mail, MetricCard, Server, SectionCard, StatusBadge, Surface, CheckCircle, Clock, Shield } from "@tapizlabs/ui";
import type { IntegrationCatalogEntry, IntegrationCatalogProvider } from "@tapizlabs/sdk/integration-catalog";

const icons = { email: Mail, storage: HardDrive, pdf: FileText, excel: Database, calendar: CalendarMonth } as const;

function dateLabel(value: string | null, locale?: string) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString(locale);
}

function connectionVariant(state: IntegrationCatalogEntry["connectionState"]) {
  if (state === "connected") return "active" as const;
  if (state === "degraded") return "warning" as const;
  if (state === "disconnected") return "danger" as const;
  if (state === "not_configured") return "inactive" as const;
  if (state === "not_applicable") return "info" as const;
  return "pending" as const;
}

function configurationVariant(state: IntegrationCatalogEntry["configurationState"]) {
  if (state === "configured") return "active" as const;
  if (state === "not_configured") return "warning" as const;
  if (state === "not_applicable") return "info" as const;
  return "pending" as const;
}

function healthVariant(status: IntegrationCatalogEntry["healthStatus"]) {
  if (status === "operational") return "active" as const;
  if (status === "degraded") return "warning" as const;
  if (status === "unavailable") return "danger" as const;
  return "inactive" as const;
}

export default function IntegrationCatalogPage() {
  const { t, i18n } = useTranslation("admin");
  useNamespace("admin");
  const catalog = useIntegrationCatalog();
  const entries = catalog.data?.providers ?? [];
  const externalProviders = entries.filter((entry) => entry.kind === "external_provider");
  const builtInExports = entries.filter((entry) => entry.kind === "built_in_export");
  const issues = entries.filter((entry) => entry.healthStatus !== "operational" || entry.configurationState === "not_configured");
  const configured = externalProviders.filter((entry) => entry.configurationState === "configured").length;

  const renderEntry = (entry: IntegrationCatalogEntry) => {
    const Icon = icons[entry.provider as IntegrationCatalogProvider];
    const isBuiltIn = entry.kind === "built_in_export";

    return (
      <Surface key={entry.provider} radius="xl" padding="md" className="group relative isolate h-full overflow-hidden border border-border/60 shadow-sm transition-shadow hover:shadow-md">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden text-primary-300">
          <Icon className="absolute -right-8 -top-9 size-32 rotate-12 opacity-[0.055]" strokeWidth={0.8} />
          <Icon className="absolute -bottom-9 left-[44%] size-20 -rotate-12 opacity-[0.03]" strokeWidth={0.8} />
          <span className="absolute -right-10 bottom-8 size-32 rounded-full bg-primary-300/5 blur-2xl" />
        </div>

        <div className="relative flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/10 text-primary-300">
              <Icon size={19} />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-txt-1">{t(`integrationCatalog.providers.${entry.provider}.name`)}</h3>
              <p className="mt-1 text-sm leading-relaxed text-txt-3">{t(`integrationCatalog.providers.${entry.provider}.description`)}</p>
            </div>
          </div>
          <StatusBadge
            variant={isBuiltIn ? "info" : "inactive"}
            label={t(`integrationCatalog.kinds.${entry.kind}`)}
          />
        </div>

        <div className="relative mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border/40 bg-ink-100/45 p-3">
            <p className="text-xs font-medium text-txt-4">{t("integrationCatalog.configurationLabel")}</p>
            <div className="mt-1.5">
              <StatusBadge variant={configurationVariant(entry.configurationState)} label={t(`integrationCatalog.configurationStates.${entry.configurationState}`)} />
            </div>
          </div>
          <div className="rounded-xl border border-border/40 bg-ink-100/45 p-3">
            <p className="text-xs font-medium text-txt-4">{t("integrationCatalog.connectionLabel")}</p>
            <div className="mt-1.5">
              <StatusBadge variant={connectionVariant(entry.connectionState)} label={t(`integrationCatalog.connectionStates.${entry.connectionState}`)} />
            </div>
          </div>
        </div>

        <div className="relative mt-4 border-t border-border/50 pt-4">
          <p className="text-xs font-medium uppercase tracking-wide text-txt-4">{t("integrationCatalog.capabilitiesLabel")}</p>
          <ul className="mt-3 space-y-2">
            {entry.capabilityKeys.map((key) => (
              <li key={key} className="flex items-start gap-2 text-sm text-txt-2">
                <CheckCircle size={16} className="mt-0.5 shrink-0 text-primary-300" />
                <span>{t(`integrationCatalog.capabilities.${key}`, { defaultValue: key })}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border/50 pt-3 text-xs text-txt-4">
          <StatusBadge
            variant={healthVariant(entry.healthStatus)}
            label={t(`integrationCatalog.healthStates.${entry.healthStatus}`)}
          />
          {entry.lastErrorCode ? (
            <span className="inline-flex min-h-6 items-center text-txt-3">
              {t(`integrationCatalog.errors.${entry.lastErrorCode}`)}
            </span>
          ) : null}
          <span className="inline-flex min-h-6 items-center gap-1.5">
            <Clock size={13} />
            {t("integrationCatalog.lastCheck", { value: dateLabel(entry.lastCheckedAt, i18n.resolvedLanguage) })}
          </span>
        </div>
      </Surface>
    );
  };

  return (
    <div className="min-w-0 space-y-5">
      <PageHeader
        icon={<Server size={18} />}
        title={t("integrationCatalog.title")}
        subtitle={t("integrationCatalog.subtitle")}
        aside={<div className="max-w-xl"><InfoBanner text={t("integrationCatalog.info")} /></div>}
      />

      {catalog.isLoading ? <PageLoadingState size="compact" /> : catalog.isError ? (
        <Surface radius="xl" padding="md"><p className="text-sm text-danger-300">{t("integrationCatalog.error")}</p></Surface>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <MetricCard label={t("integrationCatalog.summary.externalProviders")} value={externalProviders.length} description={t("integrationCatalog.summary.externalProvidersHint")} icon={<Server size={18} />} />
            <MetricCard label={t("integrationCatalog.summary.configured")} value={`${configured}/${externalProviders.length}`} description={t("integrationCatalog.summary.configuredHint")} icon={<Shield size={18} />} />
            <MetricCard label={t("integrationCatalog.summary.attention")} value={issues.length} description={t("integrationCatalog.summary.attentionHint")} icon={<Info size={18} />} trendTone={issues.length ? "warning" : "positive"} />
          </div>

          <SectionCard
            eyebrow={t("integrationCatalog.sections.externalEyebrow")}
            title={t("integrationCatalog.sections.externalTitle")}
            description={t("integrationCatalog.sections.externalDescription")}
          >
            {externalProviders.length ? <div className="grid gap-4 lg:grid-cols-2">{externalProviders.map(renderEntry)}</div> : <EmptyState glyph="empty" size="compact" title={t("integrationCatalog.emptyTitle")} description={t("integrationCatalog.emptyDescription")} />}
          </SectionCard>

          <SectionCard
            eyebrow={t("integrationCatalog.sections.builtInEyebrow")}
            title={t("integrationCatalog.sections.builtInTitle")}
            description={t("integrationCatalog.sections.builtInDescription")}
          >
            {builtInExports.length ? <div className="grid gap-4 lg:grid-cols-2">{builtInExports.map(renderEntry)}</div> : <EmptyState glyph="documents" size="compact" title={t("integrationCatalog.emptyTitle")} description={t("integrationCatalog.emptyDescription")} />}
          </SectionCard>
        </>
      )}
    </div>
  );
}
