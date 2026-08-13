interface Props {
  size?: number;
  tone?: "duotone" | "mono";
}

/**
 * Tapiz Decks mark — a foreground slide and an offset frame suggest both a
 * deck and presentation depth. The accent line reads as content at small
 * sizes and as a timeline/progress cue when enlarged.
 */
export function DecksLogoMark({ size = 20, tone = "duotone" }: Props) {
  const accent = tone === "mono" ? "currentColor" : "var(--color-primary-300)";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect
        x="12"
        y="6"
        width="29"
        height="25"
        rx="4"
        stroke={accent}
        strokeWidth="2.8"
        opacity={tone === "mono" ? 0.45 : 0.58}
      />
      <rect x="6.5" y="12.5" width="29" height="25" rx="4" stroke="currentColor" strokeWidth="3" />
      <path d="M13 21h11" stroke={accent} strokeWidth="3.4" />
      <path d="M13 27h16" stroke="currentColor" strokeWidth="2.5" opacity=".55" />
      <path d="M21 38v5M14 43h14" stroke="currentColor" strokeWidth="2.8" />
    </svg>
  );
}
