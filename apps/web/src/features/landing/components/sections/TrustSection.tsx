import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../primitives/SectionHeader";
import { QuoteCarousel, type Testimonial } from "../primitives/QuoteCarousel";
import { ThematicBgGlyphs } from "../primitives/ThematicGlyphs";
import { TrustCardQuoteMark, TrustCardStar } from "./TrustBgGraphics";

/*
 * Testimonial pull-quote carousel (auto-advancing card, see QuoteCarousel),
 * deliberately the calmest section on the page apart from the timed
 * rotation. No department/institution roster below it anymore — the old
 * list named specific faculties as adopters, which wasn't something this
 * page could actually claim.
 *
 * Section background is the same --lp-canvas as the hero (continuity, no
 * visible seam between sections) with thematic mini-glyphs (QR/checklist/
 * grade/trend, echoing HeroIllustration's motifs) instead of generic
 * HandDrawnMark shapes; the white card is reserved for the quote itself.
 */
export function TrustSection() {
  const { t } = useNamespace("landing");
  const quotes = t("trust.quotes", { returnObjects: true }) as Testimonial[];

  return (
    <section className="lp-trust-section">
      <ThematicBgGlyphs sectionClass="lp-trust" />
      <div className="lp-container">
        <div className="lp-trust-card">
          <TrustCardQuoteMark className="lp-trust-card-glyph lp-trust-card-glyph-quote" />
          <TrustCardStar className="lp-trust-card-glyph lp-trust-card-glyph-star" />
          <SectionHeader eyebrow={t("trust.kicker")} title={t("trust.headline")} align="center" />
          <QuoteCarousel quotes={quotes} prevLabel={t("trust.prevLabel")} nextLabel={t("trust.nextLabel")} />
        </div>
      </div>
    </section>
  );
}
