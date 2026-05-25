import { SEOHead } from "../../shared/components/seo/SEOHead";
import {
  BackToTop,
  Footer,
  Hero,
  LandingSectionsStack,
  Navbar,
} from "../../features/landing/components";
import "../../features/landing/styles/effects.css";

export default function LandingPage() {
  return (
    <>
      <SEOHead
        description="Tapiz LMS - moderna platforma za upravljanje evidencijom studenata, predmetima i prisustvom na nastavi. Jednostavno, brzo, pouzdano."
        canonical="/"
      />
      <div className="landing-shell min-h-screen overflow-x-hidden">
        <Navbar />
        <Hero />
        <LandingSectionsStack />
        <Footer />
        <BackToTop />
      </div>
    </>
  );
}
