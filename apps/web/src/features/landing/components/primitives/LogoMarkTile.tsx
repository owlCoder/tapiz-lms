import { EcosystemLogoMark, type LogoMarkVariant } from "../../../../shared/components/ui/EcosystemLogoMark";

export function LogoMarkTile({
  variant,
  size = 22,
  tone = "solid",
}: {
  variant: LogoMarkVariant;
  size?: number;
  tone?: "solid" | "glyph" | "mono";
}) {
  return (
    <span className="lp-logo-tile" aria-hidden="true">
      <EcosystemLogoMark variant={variant} size={size} tone={tone} />
    </span>
  );
}
