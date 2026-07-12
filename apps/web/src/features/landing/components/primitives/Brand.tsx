import { Link } from "react-router-dom";
import { EcosystemLogoMark } from "../../../../shared/components/ui/EcosystemLogoMark";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="lp-brand" aria-label="Tapiz">
      <span className="lp-brand-mark" aria-hidden="true">
        <EcosystemLogoMark variant="lms" size={compact ? 21 : 24} tone="mono" />
      </span>
      {!compact && <span className="lp-brand-name">Tapiz</span>}
    </Link>
  );
}
