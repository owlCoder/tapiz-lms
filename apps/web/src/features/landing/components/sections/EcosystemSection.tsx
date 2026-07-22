import type { CSSProperties } from "react";
import { ChevronRight } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useEcosystemProducts } from "../../hooks/useEcosystemProducts";
import { SectionHeader } from "../primitives/SectionHeader";
import { LogoMarkTile } from "../primitives/LogoMarkTile";
import { HandDrawnMark } from "../primitives/HandDrawnMark";
import { ThematicBgGlyphs } from "../primitives/ThematicGlyphs";

/*
 * Hub-and-spoke shape kept structurally; re-skinned onto the editorial
 * palette. Teal (--lp-teal) appears ONLY on spoke icon tiles here — the one
 * place it is allowed on the whole page. The pointer-tilt effect from the
 * old system is fully removed (no useTiltOnHover import/usage).
 */
export function EcosystemSection() {
  const { t } = useNamespace("landing");
  const products = useEcosystemProducts();
  const [hub, ...spokes] = products;

  return (
    <section id="ecosystem" className="lp-section lp-ecosystem-section">
      <HandDrawnMark variant="circle" className="lp-section-mark lp-ecosystem-mark" rotation={-3} />
      <ThematicBgGlyphs sectionClass="lp-ecosystem" />
      <div className="lp-container">
        <SectionHeader eyebrow={t("ecosystem.kicker")} title={t("ecosystem.headline")} description={t("ecosystem.description")} />

        <div className="lp-eco-layout">
          <a href={hub.url} target="_blank" rel="noopener noreferrer" className="lp-eco-featured">
            <span className="lp-eco-featured-top">
              <LogoMarkTile variant={hub.logoVariant} size={36} />
              <span className="lp-eco-badge">{t("ecosystem.hubBadge")}</span>
            </span>
            <span className="lp-eco-featured-name">{hub.name}</span>
            <p>{hub.description}</p>
            <span className="lp-eco-featured-connects">
              <span className="lp-eco-featured-connects-icons">
                {spokes.map((product) => (
                  <LogoMarkTile key={product.key} variant={product.logoVariant} size={26} />
                ))}
              </span>
              <span className="lp-eco-featured-connects-label">{t("ecosystem.hubConnects", { count: spokes.length })}</span>
            </span>
            <span className="lp-eco-open">
              {t("ecosystem.visit")}
              <ChevronRight size={16} aria-hidden="true" />
            </span>
          </a>

          <div className="lp-eco-list">
            {spokes.map((product, index) => (
              <a
                key={product.key}
                href={product.url}
                target="_blank"
                rel="noopener noreferrer"
                className="lp-eco-row"
                style={{ "--row-index": index } as CSSProperties}
              >
                <span className="lp-eco-row-icon" aria-hidden="true">
                  <LogoMarkTile variant={product.logoVariant} size={18} tone="mono" />
                </span>
                <span className="lp-eco-row-name">{product.name}</span>
                <span className="lp-eco-row-desc">{product.description}</span>
                <ChevronRight size={16} className="lp-eco-row-arrow" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
