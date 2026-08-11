import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useNamespace } from "../../i18n/useNamespace";
import { useLayoutEffect } from "react";
import { BackToTop, Footer, Hero, LandingSectionsStack, Navbar } from "../../features/landing";
import "../../features/landing/styles/effects.css";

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
      <SEOHead
        description={t("hero.description")}
        canonical="/"
        structuredData={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Organization",
              "@id": "https://tapiz.site/#organization",
              name: "Tapiz Labs",
              url: "https://tapiz.site/",
              logo: "https://tapiz.site/icon.svg",
            },
            {
              "@type": "SoftwareApplication",
              "@id": "https://tapiz.site/#lms",
              name: "Tapiz LMS",
              url: "https://tapiz.site/",
              applicationCategory: "EducationalApplication",
              operatingSystem: "Web, Android",
              inLanguage: ["sr-Latn-RS", "sr-Cyrl-RS", "en", "fr", "hu"],
              publisher: { "@id": "https://tapiz.site/#organization" },
            },
          ],
        }}
      />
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
