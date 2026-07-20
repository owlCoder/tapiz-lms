import type { LogoMarkVariant } from "../../../shared/components/ui/EcosystemLogoMark";

export type EcosystemProductKey =
  | "lms" | "vault" | "boards" | "whiteboard" | "playground" | "cloud" | "specsgen" | "sentinel";

export type { LogoMarkVariant };

export interface TapizProduct {
  key: EcosystemProductKey;
  url: string;
  logoVariant: LogoMarkVariant;
  /** Brand accent hex, mirrors `EcosystemLogoMark`'s `GLYPHS[variant].accent` — used for the card hover glow. */
  accent: string;
}

/**
 * Mirrors tapiz-cloud-status/src/config/products.ts (canonical ecosystem product list).
 * "pulse" is deliberately excluded — internal-only monitoring, not a public product.
 */
export const TAPIZ_PRODUCTS: TapizProduct[] = [
  { key: "lms", url: "https://tapiz.site", logoVariant: "lms", accent: "#5b74e8" },
  { key: "vault", url: "https://tapiz-vault.vercel.app", logoVariant: "vault", accent: "#b83b3b" },
  { key: "boards", url: "https://tapiz-boards.vercel.app", logoVariant: "boards", accent: "#7759c2" },
  { key: "whiteboard", url: "https://tapiz-whiteboard.vercel.app", logoVariant: "whiteboard", accent: "#23a094" },
  { key: "playground", url: "https://tapiz-playground.vercel.app", logoVariant: "playground", accent: "#fc6d26" },
  { key: "cloud", url: "https://status.tapiz.site", logoVariant: "cloud", accent: "#3fa3dc" },
  { key: "specsgen", url: "https://specsgen.vercel.app", logoVariant: "specs", accent: "#6f9d33" },
  { key: "sentinel", url: "https://sentinel.tapiz.site", logoVariant: "sentinel", accent: "#d9930d" },
];
