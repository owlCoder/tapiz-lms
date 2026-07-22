import { useEffect, useState } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Eyebrow } from "../primitives/Eyebrow";
import { HandDrawnMark } from "../primitives/HandDrawnMark";
import { ThematicBgGlyphs } from "../primitives/ThematicGlyphs";
import { TrustCardQuoteMark, TrustCardStar } from "./TrustBgGraphics";

type FeatureRow = { tag: string; title: string; body: string };

const AUTO_ADVANCE_MS = 10000;

/*
 * Compact click-tab layout: left column (eyebrow + swapping title +
 * description) is static; right column is one fixed-height card plus a row
 * of 01-05 tab numbers above it. Auto-advances every 10s (same rhythm as
 * TrustSection's QuoteCarousel); clicking a tab jumps directly and resets
 * the timer via the activeIndex dependency below. No scroll-trigger
 * mechanism — a plain click/timer-driven section has no scroll range to
 * fill, so the large blank-gap problem earlier scroll-driven versions hit
 * is architecturally impossible here.
 */
export function FeaturesSection() {
  const { t } = useNamespace("landing");
  const [activeIndex, setActiveIndex] = useState(0);

  const rows: FeatureRow[] = [
    { tag: "01", title: t("features.account.title"), body: t("features.account.body") },
    { tag: "02", title: t("features.billing.title"), body: t("features.billing.body") },
    { tag: "03", title: t("features.security.title"), body: t("features.security.body") },
    { tag: "04", title: t("features.grading.title"), body: t("features.grading.body") },
    { tag: "05", title: t("features.sync.title"), body: t("features.sync.body") },
  ];

  const active = rows[activeIndex];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % rows.length);
    }, AUTO_ADVANCE_MS);
    return () => clearInterval(timer);
  }, [rows.length, activeIndex]);

  return (
    <section id="features" className="lp-section lp-features-section">
      <div className="lp-container lp-features-layout">
        <div className="lp-features-intro">
          <ThematicBgGlyphs sectionClass="lp-features" />
          <Eyebrow>{t("features.kicker").replace(/^\/\/\s*/, "")}</Eyebrow>
          <h2 key={activeIndex}>{active.title}</h2>
          <HandDrawnMark variant="underline" className="lp-features-intro-mark" rotation={-1} />
          <p>{t("features.description")}</p>
        </div>

        <div className="lp-features-panel">
          <div className="lp-features-tabs" role="tablist">
            {rows.map((row, index) => (
              <button
                key={row.tag}
                type="button"
                role="tab"
                aria-selected={index === activeIndex}
                className={`lp-features-tab${index === activeIndex ? " is-active" : ""}`}
                onClick={() => setActiveIndex(index)}
              >
                {row.tag}
              </button>
            ))}
          </div>

          <div className="lp-features-card">
            <TrustCardQuoteMark className="lp-features-card-glyph lp-features-card-glyph-top" />
            <TrustCardStar className="lp-features-card-glyph lp-features-card-glyph-bottom" />
            <p className="lp-features-card-body" key={activeIndex}>
              <strong>{active.title}.</strong> {active.body}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
