import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useNamespace } from "../../i18n/useNamespace";
import { BackToTop, Footer, Navbar } from "../../features/landing";
import { ProductTourCta, ProductTourHero, ProductTourSectionsSwitcher, ProductTourTabsNav, useProductTourRole } from "../../features/product-tour";
import "../../features/landing/styles/effects.css";
import { useApplySkin } from "../../shared/hooks/useApplySkin";

export default function ProductTourPage() {
  useApplySkin();
  const { t } = useNamespace("productTour");
  const { activeRole, setActiveRole } = useProductTourRole();

  return (
    <>
      <SEOHead title={t("meta.title")} description={t("meta.description")} canonical="/product-tour" />
      <main className="lp-page lp-tour-page">
        <span className="lp-tour-page-aurora" aria-hidden="true" />
        <span className="lp-tour-page-grid" aria-hidden="true" />
        <Navbar />
        <ProductTourHero />
        <section className="lp-integration-section">
          <div className="lp-container">
            <ProductTourTabsNav activeRole={activeRole} onChange={setActiveRole} />
            <ProductTourSectionsSwitcher activeRole={activeRole} />
          </div>
        </section>
        <ProductTourCta />
        <Footer />
        <BackToTop />
      </main>
    </>
  );
}
