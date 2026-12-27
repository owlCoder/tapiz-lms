/**
 * The Tapiz LMS mark: the letter T built of week blocks, the accent one standing for the current
 * week. It carries its own ink tile, so it looks the same on light and dark surfaces.
 * public/icon.svg, docs/logo.svg, scripts/generate-og-image.mjs and the splash in index.html
 * repeat this geometry.
 */
const BLOCKS = [[9, 11], [19.5, 11], [30, 11], [19.5, 20.25], [19.5, 29.5]];
/** The block drawn in the accent: the foot of the letter. */
const CURRENT = 4;

export function LmsMark({ size = 34, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <rect width="48" height="48" rx="12" fill="#101112" />
      {BLOCKS.map(([x, y], index) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="9" height="7.5" rx="2.6" fill={index === CURRENT ? "var(--tapiz-accent-light, #b4cae6)" : "#fff"} />
      ))}
    </svg>
  );
}
