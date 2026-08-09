import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useNamespace } from "../../i18n/useNamespace";
import { useLayoutEffect } from "react";
import { BackToTop, Footer, Hero, LandingSectionsStack, Navbar } from "../../features/landing";

export default function LandingPage() {
  const { t } = useNamespace("landing");

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-landing", "true");
    root.removeAttribute("data-skin");
    return () => root.removeAttribute("data-landing");
  }, []);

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
