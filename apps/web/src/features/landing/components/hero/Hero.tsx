import { useEffect, useRef, useState } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { LandingButton } from "../primitives/LandingButton";
import { GooglePlayButton } from "../primitives/GooglePlayButton";
import { HandDrawnMark } from "../primitives/HandDrawnMark";
import { GrainOverlay } from "../primitives/GrainOverlay";
import { HeroIllustration } from "./HeroIllustration";
import { ThematicBgGlyphs } from "../primitives/ThematicGlyphs";

export function Hero() {
  const { t } = useNamespace("landing");
  const heroRef = useRef<HTMLElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // One-time entrance (fade+rise on copy/visual, stroke-dashoffset draw-on
  // for the illustration) gated behind a post-paint "loaded" class rather
  // than scroll — never repeats, never depends on IntersectionObserver.
  useEffect(() => {
    const raf = requestAnimationFrame(() => setIsLoaded(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <section ref={heroRef} className={`lp-hero${isLoaded ? " is-loaded" : ""}`}>
      <GrainOverlay />

      <div className="lp-hero-grid">
        <div className="lp-hero-copy">
          <span className="lp-hero-eyebrow">{t("hero.eyebrow")}</span>
          <h1 className="lp-hero-headline">
            {t("hero.headlinePrefix")}{" "}
            <span className="lp-h2-mark">
              {t("hero.headlineHighlight")}
              <HandDrawnMark variant="underline" className="lp-hero-mark" />
            </span>
          </h1>
          <p className="lp-hero-description">{t("hero.description")}</p>

          <div className="lp-hero-actions">
            <LandingButton href="/integration" variant="secondary">
              {t("hero.ctaIntegration")}
            </LandingButton>
            <GooglePlayButton label={t("hero.ctaPlayStore")} />
          </div>
        </div>

        <div className="lp-hero-visual">
          <HeroIllustration />
          <HandDrawnMark variant="check" className="lp-hero-visual-accent lp-hero-visual-accent-1" rotation={-6} />
          <HandDrawnMark variant="circle" className="lp-hero-visual-accent lp-hero-visual-accent-2" rotation={12} />
          <HandDrawnMark variant="underline" className="lp-hero-visual-accent lp-hero-visual-accent-3" rotation={-3} />
        </div>
      </div>

      <ThematicBgGlyphs sectionClass="lp-hero" />
    </section>
  );
}
