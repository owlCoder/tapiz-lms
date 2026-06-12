import { Link } from "react-router-dom";
import { LogoMark } from "@tapizlabs/ui";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="lp-brand" aria-label="Tapiz LMS">
      <span className="lp-brand-mark" aria-hidden="true">
        <LogoMark size={compact ? 21 : 24} />
      </span>
      {!compact && (
        <span className="lp-brand-name">
          Tapiz <span style={{ color: "var(--lp-accent)" }}>LMS</span>
        </span>
      )}
    </Link>
  );
}
