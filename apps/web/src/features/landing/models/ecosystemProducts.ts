import type { LogoMarkVariant } from "../../../shared/components/ui/EcosystemLogoMark";

export type EcosystemProductKey =
  | "lms" | "boards" | "whiteboard" | "playground" | "cloud" | "specsgen" | "sentinel";

export type { LogoMarkVariant };

export interface TapizProduct {
  key: EcosystemProductKey;
  url: string;
  logoVariant: LogoMarkVariant;
}

/**
 * Mirrors tapiz-cloud-status/src/config/products.ts (canonical ecosystem product list).
 * "pulse" is deliberately excluded — internal-only monitoring, not a public product.
 */
export const TAPIZ_PRODUCTS: TapizProduct[] = [
  { key: "lms", url: "https://tapiz.site", logoVariant: "lms" },
  { key: "boards", url: "https://tapiz-boards.vercel.app", logoVariant: "boards" },
  { key: "whiteboard", url: "https://tapiz-whiteboard.vercel.app", logoVariant: "whiteboard" },
  { key: "playground", url: "https://tapiz-playground.vercel.app", logoVariant: "playground" },
  { key: "cloud", url: "https://status.tapiz.site", logoVariant: "cloud" },
  { key: "specsgen", url: "https://specsgen.vercel.app", logoVariant: "specs" },
  { key: "sentinel", url: "https://sentinel.tapiz.site", logoVariant: "sentinel" },
];
