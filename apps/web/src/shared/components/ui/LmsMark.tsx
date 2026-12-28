/**
 * The Tapiz LMS mark: an open book whose two pages also read as a check mark. One colour on its
 * own tile: ink on light surfaces, inverted on dark ones (`--lms-mark-*` in index.css).
 * public/icon.svg, docs/logo.svg and the splash in index.html repeat this geometry.
 */
const PAGES = [
  "M8.5 30C16 28 22.5 30.5 28.8 35.8V54.5C22.5 50 16 48.5 8.5 49.3Z",
  "M35.2 35.8C40 24.5 47 15.5 55.5 11.5V30.5C47 34.5 40 43 35.2 54.5Z",
];

export function LmsMark({ size = 34, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <rect width="64" height="64" rx="15" fill="var(--lms-mark-tile, #101112)" />
      <g fill="var(--lms-mark-glyph, #fff)" stroke="var(--lms-mark-glyph, #fff)" strokeWidth="2.4" strokeLinejoin="round">
        {PAGES.map((d) => <path key={d} d={d} />)}
      </g>
    </svg>
  );
}
