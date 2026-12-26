import { BRAND } from "../../../config/brand";
import { StativeMark } from "./StativeMark";

interface PoweredByProps {
  /** Icon only, for narrow places such as the collapsed sidebar. */
  compact?: boolean;
  className?: string;
}

/** Link to the maker of the product. It takes the text colour of its container. */
export function PoweredBy({ compact = false, className = "" }: PoweredByProps) {
  return (
    <a
      href={BRAND.websiteUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={compact ? BRAND.poweredBy : undefined}
      title={compact ? BRAND.poweredBy : undefined}
      className={`inline-flex min-h-6 min-w-6 items-center justify-center gap-1.5 rounded-md text-center font-medium text-inherit no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${className}`.trim()}
    >
      <StativeMark size={compact ? 18 : 14} />
      {!compact && <span>{BRAND.poweredBy}</span>}
    </a>
  );
}
