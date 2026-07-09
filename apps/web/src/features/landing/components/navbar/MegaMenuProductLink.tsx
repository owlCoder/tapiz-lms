import { ExternalLink } from "@tapizlabs/ui";
import { LogoMarkTile } from "../primitives/LogoMarkTile";
import type { EcosystemProduct } from "../../hooks/useEcosystemProducts";

export function MegaMenuProductLink({ product }: { product: EcosystemProduct }) {
  return (
    <a href={product.url} target="_blank" rel="noopener noreferrer" className="lp-mega-link">
      <LogoMarkTile variant={product.logoVariant} size={20} />
      <span className="lp-mega-link-body">
        <strong>{product.name}</strong>
        <small>{product.description}</small>
      </span>
      <ExternalLink size={12} className="lp-mega-link-ext" aria-hidden="true" />
    </a>
  );
}
