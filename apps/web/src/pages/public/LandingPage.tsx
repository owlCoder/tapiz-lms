import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useNamespace } from "../../i18n/useNamespace";
import { BackToTop, Footer, Hero, LandingSectionsStack, Navbar } from "../../features/landing";
import "../../features/landing/styles/effects.css";

export default function LandingPage() {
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
              "@id": "https://tapizlms.vercel.app/#organization",
              name: "Tapiz Labs",
              url: "https://tapizlms.vercel.app/",
              logo: "https://tapizlms.vercel.app/icon.svg",
            },
            {
              "@type": "SoftwareApplication",
              "@id": "https://tapizlms.vercel.app/#lms",
              name: "Tapiz LMS",
              url: "https://tapizlms.vercel.app/",
              applicationCategory: "EducationalApplication",
              operatingSystem: "Web, Android",
              inLanguage: ["sr-Latn-RS", "sr-Cyrl-RS", "en", "fr", "hu"],
              publisher: { "@id": "https://tapizlms.vercel.app/#organization" },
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
