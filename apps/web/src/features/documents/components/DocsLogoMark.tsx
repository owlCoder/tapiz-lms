interface Props {
  size?: number;
  /** "duotone" (default) accents the "T" thread in the primary token; "mono" draws everything in currentColor - use mono on About/info screens per the Niti tone convention. */
  tone?: "duotone" | "mono";
}

/**
 * Tapiz Docs mark — two offset sheets form a compact workspace while the open
 * "T" baseline doubles as a line of text. It stays legible at toolbar size and
 * inherits the active Tapiz skin instead of baking a brand colour into the SVG.
 */
export function DocsLogoMark({ size = 20, tone = "duotone" }: Props) {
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
      <path
        d="M9 13V9a4 4 0 0 1 4-4h18l9 9v24a4 4 0 0 1-4 4h-3"
        stroke={accent}
        strokeWidth="2.8"
        opacity={tone === "mono" ? 0.45 : 0.58}
      />
      <path
        d="M27 5v7a3 3 0 0 0 3 3h10"
        stroke={accent}
        strokeWidth="2.8"
        opacity={tone === "mono" ? 0.45 : 0.58}
      />
      <rect
        x="6.5"
        y="11.5"
        width="27"
        height="32"
        rx="4"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path
        d="M13 21h14M20 21v11"
        stroke={accent}
        strokeWidth="3.4"
      />
      <path d="M13 36h14" stroke="currentColor" strokeWidth="2.5" opacity=".55" />
    </svg>
  );
}
