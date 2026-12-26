import { University, UserPlus } from "@tapizlabs/ui";
import {
  CtaBand,
  FaqSection,
  FeatureGrid,
  HomeHero,
  RecordsBand,
  RoleCards,
  SemesterSteps,
  SiteButton,
  SiteLayout,
} from "../../features/landing";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useNamespace } from "../../i18n/useNamespace";
import "../../features/landing/styles/home.css";

export default function LandingPage() {
  const { t } = useNamespace("landing");
  return (
    <SiteLayout>
      <SEOHead title={t("home.seoTitle")} description={t("home.lead")} canonical="/about" />
      <HomeHero />
      <SemesterSteps />
      <RoleCards />
      <FeatureGrid />
      <RecordsBand />
      <FaqSection />
      <CtaBand
        title={t("home.start.title")}
        text={t("home.start.text")}
        actions={(
          <>
            <SiteButton to="/register" variant="ink" icon={<UserPlus size={17} />}>{t("home.start.register")}</SiteButton>
            <SiteButton to="/integration" icon={<University size={17} />}>{t("footer.links.forFaculties")}</SiteButton>
          </>
        )}
      />
    </SiteLayout>
  );
}
