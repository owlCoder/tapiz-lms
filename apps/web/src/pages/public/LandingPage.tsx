import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useNamespace } from "../../i18n/useNamespace";
import { BackToTop, Footer, Hero, LandingSectionsStack, Navbar } from "../../features/landing";

export default function LandingPage() {
  const { t } = useNamespace("landing");

  return (
    <>
      <SEOHead description={t("hero.description")} canonical="/" />
      <main className="tapiz-enterprise-landing lp-page">
        <Navbar />
        <Hero />
        <LandingSectionsStack />
        <Footer />
        <BackToTop />
      </main>
    </>
  );
}
