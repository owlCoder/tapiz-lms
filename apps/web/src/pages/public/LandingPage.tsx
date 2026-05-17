import { Navbar, Hero, Features, RolesSection, CTA, Footer } from "../../features/landing/components";
import { StatsStrip } from "../../features/landing/components/StatsStrip";
import { LogoMarquee } from "../../features/landing/components/LogoMarquee";
import { HowItWorks } from "../../features/landing/components/HowItWorks";
import { WhyTapiz } from "../../features/landing/components/WhyTapiz";
import { Testimonials } from "../../features/landing/components/Testimonials";
import { SecuritySection } from "../../features/landing/components/SecuritySection";
import { FAQ } from "../../features/landing/components/FAQ";
import { BackToTop } from "../../features/landing/components/BackToTop";
import { PricingSection } from "../../features/landing/components/PricingSection";
import { WorkflowSection } from "../../features/landing/components/WorkflowSection";

export default function LandingPage() {
  return (
    <div className="landing-shell min-h-screen">
      <style>{`
        html { scroll-behavior: smooth; }
        @keyframes fadeUp { from { opacity:0; transform:translateY(24px); } to { opacity:1; transform:translateY(0); } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes marquee { from { transform:translateX(0) } to { transform:translateX(-50%) } }
        @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-20px)} }
        @keyframes floatReverse { 0%,100%{transform:translateY(0)} 50%{transform:translateY(20px)} }
        .animate-fade-up { animation: fadeUp 0.6s ease both; }
      `}</style>
      <Navbar />
      <Hero />
      <StatsStrip />
      <LogoMarquee />
      <Features />
      <HowItWorks />
      <WorkflowSection />
      <SecuritySection />
      <WhyTapiz />
      <RolesSection />
      <Testimonials />
      <FAQ />
      <PricingSection />
      <CTA />
      <Footer />
      <BackToTop />
    </div>
  );
}
