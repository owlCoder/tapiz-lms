import { useNamespace } from "../../../i18n/useNamespace";
import { TAPIZ_PRODUCTS, type LogoMarkVariant } from "../models/ecosystemProducts";

export interface EcosystemProduct {
  key: string;
  url: string;
  logoVariant: LogoMarkVariant;
  accent: string;
  name: string;
  description: string;
}

export function useEcosystemProducts(): EcosystemProduct[] {
  const { t } = useNamespace("landing");

  return TAPIZ_PRODUCTS.map((product) => ({
    ...product,
    name: t(`ecosystem.products.${product.key}.name`),
    description: t(`ecosystem.products.${product.key}.description`),
  }));
}
