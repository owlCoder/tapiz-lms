import { ArrowRight, BarChart, Lock, QrCode } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useEcosystemProducts } from "../../hooks/useEcosystemProducts";
import type { MegaMenuLink } from "../../models/navigation.types";
import { MegaMenuProductLink } from "./MegaMenuProductLink";
import { MegaMenuFeatureLink } from "./MegaMenuFeatureLink";

export type MegaMenuVariant = "products" | "solutions";

export function MegaMenu({
  id,
  variant,
  context = "desktop",
}: {
  id: string;
  variant: MegaMenuVariant;
  /*
   * "desktop" renders as a floating position:absolute panel (the hover
   * dropdown under the navbar trigger). "mobile" renders inline/static —
   * it sits inside the DS shell's `.tapiz-landing-navbar__drawer-collapse`
   * grid-rows height animation, which measures its child's real content
   * height to animate open/closed. An absolutely positioned child has no
   * layout height as far as its parent grid track is concerned, so the
   * mobile drawer's "Proizvodi"/"Rešenja" disclosures visually toggled
   * (chevron rotated, aria-expanded flipped) but revealed nothing — this
   * is what fixes that.
   */
  context?: "desktop" | "mobile";
}) {
  const { t } = useNamespace("landing");
  const products = useEcosystemProducts();

  const featureLinks: MegaMenuLink[] = [
    { href: "#features", icon: <QrCode size={16} />, title: t("megaMenu.solutions.oneAccount.title"), description: t("megaMenu.solutions.oneAccount.description") },
    { href: "#features", icon: <BarChart size={16} />, title: t("megaMenu.solutions.insights.title"), description: t("megaMenu.solutions.insights.description") },
    { href: "#features", icon: <Lock size={16} />, title: t("megaMenu.solutions.security.title"), description: t("megaMenu.solutions.security.description") },
  ];

  const isProducts = variant === "products";

  const panelClassName = context === "mobile" ? "lp-mega-panel lp-mega-panel--mobile" : "lp-mega-panel";

  return (
    <div id={id} role="region" aria-label={isProducts ? t("megaMenu.ecosystem.heading") : t("megaMenu.solutions.heading")} className={panelClassName}>
      <div className="lp-mega-panel-inner">
        <div className="lp-mega-column-links">
          {isProducts
            ? products.map((product) => <MegaMenuProductLink key={product.key} product={product} />)
            : featureLinks.map((link) => <MegaMenuFeatureLink key={link.title} link={link} />)}
        </div>

        <div className="lp-mega-viewall-row">
          <a href={isProducts ? "#ecosystem" : "#features"} className="lp-mega-viewall">
            <span>{isProducts ? t("megaMenu.ecosystem.viewAllLabel") : t("megaMenu.solutions.viewAllLabel")}</span>
            <ArrowRight size={14} />
          </a>
        </div>
      </div>
    </div>
  );
}
