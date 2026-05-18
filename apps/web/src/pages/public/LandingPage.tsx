import { Navbar, Hero, Features, CTA, Footer } from "../../features/landing/components";
import { FAQ } from "../../features/landing/components/FAQ";
import { BackToTop } from "../../features/landing/components/BackToTop";
import { PricingSection } from "../../features/landing/components/PricingSection";
import { BentoSection } from "../../features/landing/components/BentoSection";
import { WhyTapiz } from "../../features/landing/components/WhyTapiz";

export default function LandingPage() {
  return (
    <div className="landing-shell min-h-screen">
      <style>{`
        html { scroll-behavior: smooth; }
        @keyframes fadeUp { from { opacity:0; transform:translateY(24px); } to { opacity:1; transform:translateY(0); } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-20px)} }
        @keyframes floatReverse { 0%,100%{transform:translateY(0)} 50%{transform:translateY(20px)} }
        .animate-fade-up { animation: fadeUp 0.6s ease both; }
      `}</style>
      <Navbar />
      <Hero />
      <BentoSection />
      <Features />
      <WhyTapiz />
      <FAQ />
      <PricingSection />
      <CTA />
      <Footer />
      <BackToTop />
    </div>
  );
}
