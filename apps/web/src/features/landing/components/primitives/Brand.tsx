import { Link } from "react-router-dom";
import { EcosystemLogoMark } from "../../../../shared/components/ui/EcosystemLogoMark";

export function Brand({ compact = false, size }: { compact?: boolean; size?: number }) {
  return (
    <Link to="/" className="lp-brand" aria-label="Tapiz LMS">
      <span className="lp-brand-mark" aria-hidden="true">
        <EcosystemLogoMark variant="lms" size={size ?? (compact ? 28 : 32)} tone="mono" />
      </span>
      {!compact && <span className="lp-brand-name">Tapiz LMS</span>}
    </Link>
  );
}
