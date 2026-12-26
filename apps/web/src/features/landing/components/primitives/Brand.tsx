import { Link } from "react-router-dom";
import { LmsMark } from "../../../../shared/components/ui/LmsMark";

export function Brand({ compact = false, size }: { compact?: boolean; size?: number }) {
  return (
    <Link to="/" className="lp-brand" aria-label="Tapiz LMS">
      <span className="lp-brand-mark" aria-hidden="true">
        <LmsMark size={size ?? (compact ? 28 : 32)} />
      </span>
      {!compact && <span className="lp-brand-name">Tapiz LMS</span>}
    </Link>
  );
}
