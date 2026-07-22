/*
 * feTurbulence-based film grain, used only in the hero (per DESIGN.md) at
 * ~3-4% opacity via the `.lp-hero-noise` CSS class (background sized from
 * this filter's output). Kept as an inline <svg> filter rather than a
 * data-URI background-image so it composes cleanly with the hero's
 * `.is-loaded` one-shot entrance transition without a separate network
 * request.
 */
export function GrainOverlay({ className = "lp-hero-noise" }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} width="100%" height="100%" preserveAspectRatio="none">
      <filter id="lp-grain-filter">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} stitchTiles="stitch" />
      </filter>
      <rect width="100%" height="100%" filter="url(#lp-grain-filter)" />
    </svg>
  );
}
