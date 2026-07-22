/*
 * The page's one recurring bespoke-feeling element: 4 hand-authored bezier
 * stroke marks, rust by default, reused under emphasized H2 words, in the
 * hero, in badges/emphasis (circle), and flanking the closing CTA copy.
 * Kept intentionally simple (flat SVG paths, no filters) so it never reads
 * as a generic "squiggle" clip-art asset.
 */
export type HandDrawnMarkVariant = "underline" | "circle" | "check" | "swoosh";

const VIEW_BOX: Record<HandDrawnMarkVariant, string> = {
  underline: "0 0 160 20",
  circle: "0 0 120 120",
  check: "0 0 60 44",
  swoosh: "0 0 90 40",
};

function MarkPath({ variant }: { variant: HandDrawnMarkVariant }) {
  switch (variant) {
    case "underline":
      return (
        <path
          d="M3 13.5C24 6.8 46.2 4.1 68 5.6C90 7.1 110.8 13.9 133 11.4C144 10.1 152 9 157 7.8"
          fill="none"
          stroke="currentColor"
          strokeWidth={5}
          strokeLinecap="round"
        />
      );
    case "circle":
      return (
        <path
          d="M100 24C78 8 40 4 21 20C1 37 4 68 24 88C46 110 82 114 101 96C119 79 118 46 100 30"
          fill="none"
          stroke="currentColor"
          strokeWidth={6}
          strokeLinecap="round"
        />
      );
    case "check":
      return (
        <path
          d="M4 22C10 28 17 35 22 39C30 27 42 12 56 4"
          fill="none"
          stroke="currentColor"
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    case "swoosh":
      return (
        <path
          d="M3 34C24 8 54 4 79 14M79 14L67 8M79 14L73 26"
          fill="none"
          stroke="currentColor"
          strokeWidth={5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    default:
      return null;
  }
}

export function HandDrawnMark({
  variant,
  className = "",
  color = "var(--lp-rust)",
  rotation = -1.5,
}: {
  variant: HandDrawnMarkVariant;
  className?: string;
  color?: string;
  rotation?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox={VIEW_BOX[variant]}
      className={className}
      style={{ color, transform: `rotate(${rotation}deg)` }}
    >
      <MarkPath variant={variant} />
    </svg>
  );
}
