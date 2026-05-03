// pages/public/LandingPage.tsx
// Refactored: components split into /components/landing/
import { Navbar, Hero, Features, RolesSection, CTA, Footer } from "../../components/landing";

export default function LandingPage() {
  return (
    <div className="bg-[#020810] min-h-screen scroll-smooth">
      <style>{`
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(18px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50%       { transform: translateY(-28px); }
        }
        @keyframes floatReverse {
          0%, 100% { transform: translateY(0); }
          50%       { transform: translateY(28px); }
        }
        @keyframes beamSlide {
          0%   { transform: rotate(10deg) translateX(-5%) translateY(-5%); opacity: 0.4; }
          100% { transform: rotate(20deg) translateX(8%)  translateY(8%);  opacity: 1; }
        }
        .animate-fade-up {
          animation: fadeUp 0.5s ease both;
        }

        /* Scrollbar */
        ::-webkit-scrollbar       { width: 6px; }
        ::-webkit-scrollbar-track { background: #020810; }
        ::-webkit-scrollbar-thumb { background: #185FA5; border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: #378ADD; }
      `}</style>

      <Navbar />
      <Hero />
      <Features />
      <RolesSection />
      <CTA />
      <Footer />
    </div>
  );
}
