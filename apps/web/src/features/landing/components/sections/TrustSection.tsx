import { useNamespace } from "../../../../i18n/useNamespace";
import { useEcosystemProducts } from "../../hooks/useEcosystemProducts";
import { LogoMarkTile } from "../primitives/LogoMarkTile";

export function TrustSection() {
  const { t } = useNamespace("landing");
  const products = useEcosystemProducts();

  const track = (ariaHidden: boolean) => (
    <div className="lp-trust-track" aria-hidden={ariaHidden || undefined}>
      {products.map((product) => (
        <a
          key={product.key}
          href={product.url}
          target="_blank"
          rel="noopener noreferrer"
          className="lp-trust-item"
          tabIndex={ariaHidden ? -1 : undefined}
        >
          <LogoMarkTile variant={product.logoVariant} size={18} />
          <span>{product.name}</span>
        </a>
      ))}
    </div>
  );

  return (
    <section className="lp-trust-section">
      <div className="lp-container">
        <p className="lp-trust-label">{t("trust.label")}</p>
      </div>
      <div className="lp-trust-marquee">
        {track(false)}
        {track(true)}
        {track(true)}
      </div>
    </section>
  );
}
