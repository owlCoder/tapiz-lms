import { useEffect, useRef, type ReactNode } from "react";
import { Navbar, Hero, Features, CTA, Footer } from "../../features/landing/components";
import { FAQ } from "../../features/landing/components/sections/FAQ";
import { BackToTop } from "../../features/landing/components/footer/BackToTop";
import { PricingSection } from "../../features/landing/components/sections/PricingSection";
import { BentoSection } from "../../features/landing/components/sections/BentoSection";
import { WhyTapiz } from "../../features/landing/components/sections/WhyTapiz";

/* Scroll-triggered fade-in wrapper */
export function FadeIn({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { el.style.opacity = "1"; el.style.transform = "translateY(0)"; obs.disconnect(); } },
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <div ref={ref} className={className}
      style={{ opacity: 0, transform: "translateY(28px)", transition: `opacity 0.6s ease ${delay}ms, transform 0.6s ease ${delay}ms` }}>
      {children}
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="landing-shell min-h-screen overflow-x-hidden">
      <style>{`
        html { scroll-behavior: smooth; }

        /* ── Keyframes ── */
        @keyframes fadeUp        { from { opacity:0; transform:translateY(24px); } to { opacity:1; transform:translateY(0); } }
        @keyframes float         { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-14px)} }
        @keyframes floatReverse  { 0%,100%{transform:translateY(0)} 50%{transform:translateY(14px)} }
        @keyframes pulse         { 0%,100%{opacity:1} 50%{opacity:0.35} }
        @keyframes beamSlide     { 0%{transform:translateX(-100%) skewX(-12deg)} 100%{transform:translateX(220%) skewX(-12deg)} }
        @keyframes borderGlow    { 0%,100%{opacity:0.4} 50%{opacity:1} }
        @keyframes countUp       { from{opacity:0;transform:scale(0.85)} to{opacity:1;transform:scale(1)} }
        @keyframes shimmer       { 0%{background-position:200% center} 100%{background-position:-200% center} }
        @keyframes scanline      { 0%{transform:translateY(-100%)} 100%{transform:translateY(400%)} }

        .animate-fade-up  { animation: fadeUp 0.6s ease both; }
        .animate-float    { animation: float 5s ease-in-out infinite; }

        /* Beam sweep on hover — applied via JS class */
        .beam-card::after {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0; bottom: 0;
          background: linear-gradient(105deg, transparent 40%, rgba(94,231,255,0.06) 50%, transparent 60%);
          transform: translateX(-100%) skewX(-12deg);
          pointer-events: none;
        }
        .beam-card:hover::after { animation: beamSlide 0.7s ease forwards; }

        /* Gradient border glow */
        .glow-border {
          position: relative;
        }
        .glow-border::before {
          content: '';
          position: absolute;
          inset: -1px;
          background: linear-gradient(135deg, var(--color-primary-300), transparent 50%, var(--color-primary-300));
          opacity: 0;
          transition: opacity 0.3s;
          pointer-events: none;
          z-index: 0;
        }
        .glow-border:hover::before { opacity: 0.25; animation: borderGlow 2s ease-in-out infinite; }

        /* Shimmer text */
        .shimmer-text {
          background: linear-gradient(90deg, var(--color-primary-300) 0%, #fff 40%, var(--color-primary-300) 60%, #fff 80%, var(--color-primary-300) 100%);
          background-size: 200% auto;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          animation: shimmer 4s linear infinite;
        }

        /* Scanline overlay on bento cards */
        .scanline-card::after {
          content: '';
          position: absolute;
          left: 0; right: 0; height: 2px;
          background: linear-gradient(90deg, transparent, rgba(94,231,255,0.15), transparent);
          animation: scanline 4s linear infinite;
          pointer-events: none;
        }

        /* Noise texture overlay */
        .noise::before {
          content: '';
          position: absolute;
          inset: 0;
          opacity: 0.025;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E");
          pointer-events: none;
        }

        /* Radial glow spot */
        .radial-glow::after {
          content: '';
          position: absolute;
          width: 600px; height: 600px;
          border-radius: 50%;
          background: radial-gradient(circle, color-mix(in srgb, var(--color-primary-300) 6%, transparent) 0%, transparent 70%);
          pointer-events: none;
          top: -200px; right: -200px;
        }
      `}</style>

      <Navbar />
      <Hero />

      <FadeIn delay={0}>
        <BentoSection />
      </FadeIn>

      <FadeIn delay={0}>
        <Features />
      </FadeIn>

      <FadeIn delay={0}>
        <WhyTapiz />
      </FadeIn>

      <FadeIn delay={0}>
        <PricingSection />
      </FadeIn>

      <FadeIn delay={0}>
        <FAQ />
      </FadeIn>

      <CTA />
      <Footer />
      <BackToTop />
    </div>
  );
}
