import { useTranslation } from "react-i18next";
import { CheckCircle, EmptyState, FormError, InfoBanner, Panel, Server } from "@tapizlabs/ui";
import { useIntegrationCatalog } from "../../features/integrationCatalog";
import { IntegrationRow } from "../../features/integrationCatalog/components/IntegrationRow";
import { useNamespace } from "../../i18n/useNamespace";
import { ScreenTitle } from "../../shared/components/ui/ScreenTitle";
import { StatTiles } from "../../shared/components/ui/StatTiles";
import { PageLoadingState } from "../../shared/components/ui/skeleton/PageLoadingState";

export default function IntegrationCatalogPage() {
  const { t } = useTranslation("admin");
  useNamespace("admin");
  const catalog = useIntegrationCatalog();
  const entries = catalog.data?.providers ?? [];
  const external = entries.filter((entry) => entry.kind === "external_provider");
  const builtIn = entries.filter((entry) => entry.kind === "built_in_export");
  const issues = entries.filter((entry) => entry.healthStatus !== "operational" || entry.configurationState === "not_configured");
  const configured = external.filter((entry) => entry.configurationState === "configured").length;
  const sections = [
    { key: "external", title: t("integrationCatalog.sections.externalTitle"), icon: <Server size={16} />, items: external },
    { key: "builtIn", title: t("integrationCatalog.sections.builtInTitle"), icon: <CheckCircle size={16} />, items: builtIn },
  ];

  return (
    <div className="flex flex-col gap-4">
      <ScreenTitle title={t("integrationCatalog.title")} subtitle={t("integrationCatalog.subtitle")} />
      <InfoBanner text={t("integrationCatalog.info")} />

      {catalog.isLoading ? (
        <PageLoadingState size="compact" />
      ) : catalog.isError ? (
        <FormError message={t("integrationCatalog.error")} />
      ) : (
        <>
          <StatTiles
            items={[
              { label: t("integrationCatalog.summary.externalProviders"), value: external.length },
              { label: t("integrationCatalog.summary.configured"), value: `${configured}/${external.length}` },
              { label: t("integrationCatalog.summary.attention"), value: issues.length, tone: issues.length ? "warn" : "good" },
            ]}
          />
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {sections.map((section) => (
              <Panel key={section.key} title={section.title} icon={section.icon} count={section.items.length}>
                {section.items.length === 0 ? (
                  <EmptyState size="compact" surface={false} icon={section.icon} title={t("integrationCatalog.emptyTitle")} description={t("integrationCatalog.emptyDescription")} />
                ) : (
                  <ul>
                    {section.items.map((entry) => <IntegrationRow key={entry.provider} entry={entry} />)}
                  </ul>
                )}
              </Panel>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
