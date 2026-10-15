import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useNamespace } from "../../i18n/useNamespace";
import { BackToTop, Footer, Navbar } from "../../features/landing";
import { IntegrationHero, IntegrationSectionsSwitcher, IntegrationTabsNav, useIntegrationTabs } from "../../features/integration";
import "../../features/landing/styles/effects.css";
import { useApplySkin } from "../../shared/hooks/useApplySkin";

export default function IntegrationPage() {
  useApplySkin();
  const { t } = useNamespace("integration");
  const { activeId, setActiveSection } = useIntegrationTabs();

  return (
    <>
      <SEOHead title={t("meta.title")} description={t("meta.description")} canonical="/integration" />
      <main className="lp-page">
        <Navbar />
        <IntegrationHero />
        <section className="lp-integration-section">
          <div className="lp-container">
            <IntegrationTabsNav activeId={activeId} onChange={setActiveSection} />
            <IntegrationSectionsSwitcher activeId={activeId} />
          </div>
        </section>
        <Footer />
        <BackToTop />
      </main>
    </>
  );
}
