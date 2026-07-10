import { Link } from "react-router-dom";
import { LogoMark } from "@tapizlabs/ui";

// The landing page itself uses the original purple/indigo "Ink & Ember"
// brand (`--lp-purple` in effects.css) by design — but the navbar/header
// brand mark is a deliberate exception and stays Ocean blue. @tapizlabs/ui's
// LogoMark hardcodes its solid-tile fill to a literal purple SVG attribute
// (not a CSS variable, so it can't be retargeted via `--lp-purple`), so pin
// this one call site to the literal Ocean primary-300 (light) hex instead.
const OCEAN_LOGO_FILL = "#2f6ab6";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="lp-brand" aria-label="Tapiz">
      <span className="lp-brand-mark" aria-hidden="true">
        <LogoMark variant="lms" size={compact ? 21 : 24} bgFill={OCEAN_LOGO_FILL} />
      </span>
      {!compact && <span className="lp-brand-name">Tapiz</span>}
    </Link>
  );
}
