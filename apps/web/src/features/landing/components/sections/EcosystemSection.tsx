import { ChevronRight } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useEcosystemProducts } from "../../hooks/useEcosystemProducts";
import { SectionHeader } from "../primitives/SectionHeader";
import { LogoMarkTile } from "../primitives/LogoMarkTile";

export function EcosystemSection() {
  const { t } = useNamespace("landing");
  const products = useEcosystemProducts();
  const [hub, ...spokes] = products;

  return (
    <section id="ecosystem" className="lp-section lp-ecosystem-section">
      <div className="lp-container">
        <SectionHeader eyebrow={t("ecosystem.kicker")} title={t("ecosystem.headline")} description={t("ecosystem.description")} />

        <a href={hub.url} target="_blank" rel="noopener noreferrer" className="lp-eco-featured">
          <span className="lp-eco-featured-top">
            <LogoMarkTile variant={hub.logoVariant} size={40} />
            <span className="lp-eco-badge">{t("ecosystem.hubBadge")}</span>
          </span>
          <span className="lp-eco-featured-name">{hub.name}</span>
          <p>{hub.description}</p>
          <span className="lp-eco-open">
            {t("ecosystem.visit")}
            <ChevronRight size={16} aria-hidden="true" />
          </span>
        </a>

        <div className="lp-eco-grid">
          {spokes.map((product) => (
            <a
              key={product.key}
              href={product.url}
              target="_blank"
              rel="noopener noreferrer"
              className="lp-eco-card"
            >
              <LogoMarkTile variant={product.logoVariant} size={30} />
              <span className="lp-eco-name">{product.name}</span>
              <p>{product.description}</p>
              <span className="lp-eco-open">
                {t("ecosystem.visit")}
                <ChevronRight size={16} aria-hidden="true" />
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
