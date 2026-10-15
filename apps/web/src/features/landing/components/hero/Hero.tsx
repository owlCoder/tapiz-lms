import { useEffect, useState } from "react";
import { ArrowRight, Globe, Smartphone } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { EcosystemLogoMark } from "../../../../shared/components/ui/EcosystemLogoMark";
import { LandingButton } from "../primitives/LandingButton";
import { HeroVisual } from "./HeroVisual";
import { LogoStrip } from "./LogoStrip";
import "../../styles/hero.css";

const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=rs.tapizlabs.lms";

export function Hero() {
  const { t } = useNamespace("landing");
  const [isLoaded, setIsLoaded] = useState(false);

  // One-time entrance gated behind a post-paint class, never scroll-driven.
  useEffect(() => {
    const raf = requestAnimationFrame(() => setIsLoaded(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <>
      <section className={`lp-hero${isLoaded ? " is-loaded" : ""}`}>
        <div className="lp-hero-grid">
          <div className="lp-hero-copy">
            <a href="#ecosystem" className="lp-hero-proof">
              <span className="lp-hero-proof-mark" aria-hidden="true">
                <EcosystemLogoMark variant="lms" size={22} tone="mono" />
              </span>
              <span className="lp-hero-proof-text">
                <strong>{t("hero.proofTitle")}</strong>
                <span>{t("hero.proofLink")}</span>
              </span>
            </a>

            <h1 className="lp-hero-wordmark">
              {t("hero.wordmark")}
              <sup aria-hidden="true">+</sup>
            </h1>

            <div className="lp-hero-rule" />
            <p className="lp-hero-lede">{t("hero.lede")}</p>

            <div className="lp-hero-meta">
              <span className="lp-hero-meta-icons" aria-hidden="true">
                <i><Globe size={14} /></i>
                <i><Smartphone size={14} /></i>
              </span>
              <span className="lp-hero-meta-text">
                <span>{t("hero.metaTitle")}</span>
                <span>{t("hero.metaSub")}</span>
              </span>
              <span className="lp-hero-meta-sep" aria-hidden="true">/</span>
              <strong className="lp-hero-meta-stat">{t("hero.metaLanguages")}</strong>
            </div>
            <div className="lp-hero-rule" />

            <div className="lp-hero-actions">
              <LandingButton href="/integration" variant="primary">
                {t("hero.ctaIntegration")}
              </LandingButton>
              <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" className="lp-hero-textlink">
                {t("hero.ctaPlayStore")}
                <ArrowRight size={14} aria-hidden="true" />
              </a>
            </div>
          </div>

          <HeroVisual />
        </div>
      </section>

      <LogoStrip />
    </>
  );
}
