import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useNamespace } from "../../i18n/useNamespace";
import { SiteLayout } from "../../features/landing";
import { IntegrationHero, IntegrationSectionsSwitcher, IntegrationTabsNav, useIntegrationTabs } from "../../features/integration";
import "../../features/integration/styles/integration.css";

export default function IntegrationPage() {
  const { t } = useNamespace("integration");
  const { activeId, setActiveSection } = useIntegrationTabs();

  return (
    <SiteLayout>
      <SEOHead title={t("meta.title")} description={t("meta.description")} canonical="/integration" />
      <IntegrationHero />
      <section className="site-wrap site-section int-layout">
        <IntegrationTabsNav activeId={activeId} onChange={setActiveSection} />
        <IntegrationSectionsSwitcher activeId={activeId} />
      </section>
    </SiteLayout>
  );
}
