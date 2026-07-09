import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useNamespace } from "../../i18n/useNamespace";
import { BackToTop, Footer, Hero, LandingSectionsStack, Navbar, useLandingDefaultTheme } from "../../features/landing";

export default function LandingPage() {
  const { t } = useNamespace("landing");
  useLandingDefaultTheme();

  return (
    <>
      <SEOHead description={t("hero.description")} canonical="/" />
      <main className="lp-page">
        <Navbar />
        <Hero />
        <LandingSectionsStack />
        <Footer />
        <BackToTop />
      </main>
    </>
  );
}
