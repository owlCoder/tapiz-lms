import { useNamespace } from "../../../../i18n/useNamespace";
import { EcosystemLogoMark } from "../../../../shared/components/ui/EcosystemLogoMark";
import { useEcosystemProducts } from "../../hooks/useEcosystemProducts";

/** Grayscale wordmark row under the hero: the products that share one Tapiz account. */
export function LogoStrip() {
  const { t } = useNamespace("landing");
  const products = useEcosystemProducts();

  return (
    <div className="lp-logo-strip">
      <ul className="lp-logo-strip-row" aria-label={t("hero.logosLabel")}>
        {products.map((product) => (
          <li key={product.key}>
            <EcosystemLogoMark variant={product.logoVariant} size={22} tone="mono" />
            <span>{product.name.replace(/^Tapiz\s+/, "")}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
