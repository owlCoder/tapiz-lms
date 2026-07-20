import { useNamespace } from "../../../../i18n/useNamespace";
import { useEcosystemProducts } from "../../hooks/useEcosystemProducts";
import { LogoMarkTile } from "../primitives/LogoMarkTile";

export function TrustSection() {
  const { t } = useNamespace("landing");
  const products = useEcosystemProducts();

  return (
    <section className="lp-trust-section">
      <div className="lp-container lp-trust-shell">
        <p className="lp-trust-label">{t("trust.label")}</p>
        <div className="lp-trust-products">
          {products.map((product) => (
        <a
          key={product.key}
          href={product.url}
          target="_blank"
          rel="noopener noreferrer"
          className="lp-trust-item"
        >
          <LogoMarkTile variant={product.logoVariant} size={18} />
          <span>{product.name}</span>
        </a>
          ))}
        </div>
      </div>
    </section>
  );
}
