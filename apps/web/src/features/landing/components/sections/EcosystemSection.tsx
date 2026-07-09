import { ChevronRight } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useEcosystemProducts } from "../../hooks/useEcosystemProducts";
import { SectionHeader } from "../primitives/SectionHeader";
import { LogoMarkTile } from "../primitives/LogoMarkTile";

export function EcosystemSection() {
  const { t } = useNamespace("landing");
  const products = useEcosystemProducts();

  return (
    <section id="ecosystem" className="lp-section lp-ecosystem-section">
      <div className="lp-container">
        <SectionHeader eyebrow={t("ecosystem.kicker")} title={t("ecosystem.headline")} description={t("ecosystem.description")} />

        <div className="lp-industry-grid">
          {products.map((product) => (
            <div key={product.key} className="lp-industry-card">
              <LogoMarkTile variant={product.logoVariant} size={32} />
              <a href={product.url} target="_blank" rel="noopener noreferrer" className="lp-industry-card-link">
                <span>{product.name}</span>
                <ChevronRight size={18} aria-hidden="true" />
              </a>
              <p>{product.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
