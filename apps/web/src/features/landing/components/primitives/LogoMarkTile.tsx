import { LogoMark } from "@tapizlabs/ui";
import type { LogoMarkVariant } from "../../models/ecosystemProducts";

export function LogoMarkTile({
  variant,
  size = 22,
  tone = "solid",
}: {
  variant: LogoMarkVariant;
  size?: number;
  tone?: "solid" | "outline" | "glyph";
}) {
  return (
    <span className="lp-logo-tile" aria-hidden="true">
      <LogoMark variant={variant} size={size} tone={tone} />
    </span>
  );
}
