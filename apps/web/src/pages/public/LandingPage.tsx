import { Navbar, Hero, Features, RolesSection, CTA, Footer } from "../../components/landing";
import { StatsStrip } from "../../components/landing/StatsStrip";
import { LogoMarquee } from "../../components/landing/LogoMarquee";
import { HowItWorks } from "../../components/landing/HowItWorks";
import { WhyTapiz } from "../../components/landing/WhyTapiz";
import { Testimonials } from "../../components/landing/Testimonials";

export default function LandingPage() {
  return (
    <div className="bg-[#040c1e] min-h-screen text-white" style={{ fontFamily: "'DM Sans', -apple-system, system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,700;0,9..40,900;1,9..40,400&display=swap');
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
      <WhyTapiz />
      <RolesSection />
      <Testimonials />
      <CTA />
      <Footer />
    </div>
  );
}
