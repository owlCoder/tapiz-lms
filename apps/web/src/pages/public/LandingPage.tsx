import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useNamespace } from "../../i18n/useNamespace";
import { BackToTop, Footer, Hero, LandingSectionsStack, Navbar } from "../../features/landing";
import "../../features/landing/styles/effects.css";
import { useApplySkin } from "../../shared/hooks/useApplySkin";

export default function LandingPage() {
  useApplySkin();
  const { t } = useNamespace("landing");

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
      <main className="lp-page lp-framed">
        <div className="lp-sheet">
          <Navbar />
          <Hero />
          <LandingSectionsStack />
          <Footer />
        </div>
        <BackToTop />
      </main>
    </>
  );
}
