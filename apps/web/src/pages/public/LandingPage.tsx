import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Play, UserPlus } from "@tapizlabs/ui";
import {
  CtaBand,
  FaqSection,
  FeatureGrid,
  HomeHero,
  RecordsBand,
  SemesterSteps,
  SiteButton,
  SiteLayout,
} from "../../features/landing";
import { ProductTourDemo } from "../../features/product-tour";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useNamespace } from "../../i18n/useNamespace";
import "../../features/landing/styles/home.css";

export default function LandingPage() {
  const { t } = useNamespace("landing");
  const { hash } = useLocation();

  // The page is drawn after the browser has already looked for the anchor, so go there ourselves.
  useEffect(() => {
    if (!hash) return;
    const frame = requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, [hash]);

  return (
    <SiteLayout>
      <SEOHead title={t("home.seoTitle")} description={t("home.lead")} canonical="/about" />
      <HomeHero />
      <SemesterSteps />
      <ProductTourDemo />
      <FeatureGrid />
      <RecordsBand />
      <FaqSection />
      <CtaBand
        title={t("home.start.title")}
        text={t("home.start.text")}
        actions={(
          <>
            <SiteButton to="/register" variant="ink" icon={<UserPlus size={17} />}>{t("home.start.register")}</SiteButton>
            <SiteButton to="#demo" icon={<Play size={17} />}>{t("navbar.productTour")}</SiteButton>
          </>
        )}
      />
    </SiteLayout>
  );
}
