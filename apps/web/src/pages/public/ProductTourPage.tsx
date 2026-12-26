import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useNamespace } from "../../i18n/useNamespace";
import { SiteLayout } from "../../features/landing";
import { ProductTourCta, ProductTourHero, ProductTourSectionsSwitcher, ProductTourTabsNav, useProductTourRole } from "../../features/product-tour";
import "../../features/product-tour/styles/tour.css";

export default function ProductTourPage() {
  const { t } = useNamespace("productTour");
  const { activeRole, setActiveRole } = useProductTourRole();

  return (
    <SiteLayout>
      <SEOHead title={t("meta.title")} description={t("meta.description")} canonical="/product-tour" />
      <ProductTourHero />
      <section className="site-wrap site-section">
        <ProductTourTabsNav activeRole={activeRole} onChange={setActiveRole} />
        <ProductTourSectionsSwitcher activeRole={activeRole} />
      </section>
      <ProductTourCta />
    </SiteLayout>
  );
}
