import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../primitives/SectionHeader";
import { QuoteCarousel, type Testimonial } from "../primitives/QuoteCarousel";

/*
 * Testimonial pull-quote carousel (auto-advancing card, see QuoteCarousel),
 * deliberately the calmest section on the page apart from the timed
 * rotation. No department/institution roster below it anymore — the old
 * list named specific faculties as adopters, which wasn't something this
 * page could actually claim.
 *
 * The card is a gray-gradient panel, the same surface as the hero, so the
 * quote reads as the page's second "stage" without extra decoration.
 */
export function TrustSection() {
  const { t } = useNamespace("landing");
  const quotes = t("trust.quotes", { returnObjects: true }) as Testimonial[];

  return (
    <section className="lp-trust-section">
      <div className="lp-container">
        <div className="lp-trust-card">
          <SectionHeader eyebrow={t("trust.kicker")} title={t("trust.headline")} align="center" />
          <QuoteCarousel quotes={quotes} prevLabel={t("trust.prevLabel")} nextLabel={t("trust.nextLabel")} />
        </div>
      </div>
    </section>
  );
}
