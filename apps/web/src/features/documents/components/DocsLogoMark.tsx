interface Props {
  size?: number;
  /** "duotone" (default) accents the "T" thread in the primary token; "mono" draws everything in currentColor - use mono on About/info screens per the Niti tone convention. */
  tone?: "duotone" | "mono";
}

/**
 * Tapiz Docs mark - a document sheet with a "T" thread inside. Theme-aware by design:
 * the sheet outline draws in `currentColor` (inherits the surrounding text color in any
 * theme/skin) and the "T" draws in the primary token (duotone) or currentColor (mono) so
 * it re-colors under all 8 skins. Follows the Niti duotone (ink + accent thread) on the
 * 48-unit grid; no halo stroke is needed because the accent never crosses the outline.
 */
export function DocsLogoMark({ size = 20, tone = "duotone" }: Props) {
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
      {/* Document sheet with folded corner - ink stroke, inherits text color */}
      <path
        d="M29 5H13a3 3 0 0 0-3 3v32a3 3 0 0 0 3 3h22a3 3 0 0 0 3-3V14L29 5Z"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path d="M29 5v8a2 2 0 0 0 2 2h7" stroke="currentColor" strokeWidth="3" />
      {/* "T" thread - primary token (duotone) or currentColor (mono) */}
      <path
        d="M17 23h13M23.5 23v12"
        stroke={tone === "mono" ? "currentColor" : "var(--color-primary-300)"}
        strokeWidth="3.2"
      />
    </svg>
  );
}
