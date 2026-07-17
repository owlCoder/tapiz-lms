import { EcosystemLogoMark, type LogoMarkVariant } from "../../../../shared/components/ui/EcosystemLogoMark";

const GLYPHS: { variant: LogoMarkVariant; className: string }[] = [
  { variant: "lms", className: "lp-hero-glyph lp-hero-glyph-1" },
  { variant: "boards", className: "lp-hero-glyph lp-hero-glyph-2" },
  { variant: "whiteboard", className: "lp-hero-glyph lp-hero-glyph-3" },
  { variant: "playground", className: "lp-hero-glyph lp-hero-glyph-4" },
  { variant: "cloud", className: "lp-hero-glyph lp-hero-glyph-5" },
  { variant: "specs", className: "lp-hero-glyph lp-hero-glyph-6" },
  { variant: "pulse", className: "lp-hero-glyph lp-hero-glyph-7 lp-hero-glyph-glitch" },
  { variant: "sentinel", className: "lp-hero-glyph lp-hero-glyph-8" },
];

export function HeroBackdrop() {
  return (
    <div className="lp-hero-backdrop" aria-hidden="true">
      {GLYPHS.map(({ variant, className }) => (
        <EcosystemLogoMark key={variant} variant={variant} tone="glyph" haloVar="--lp-hero-glyph-halo" className={className} />
      ))}
    </div>
  );
}
