/**
 * The Tapiz LMS mark: an open book made of the same pills as the Stative Boards mark, with the
 * lime line standing for the current week. It carries its own ink tile, so it looks the same on
 * light and dark surfaces. public/icon.svg and the splash in index.html repeat this geometry.
 */
const PILLS = [
  "M12 13L21 16", "M36 13L27 16",
  "M12 22L21 25", "M36 22L27 25",
  "M12 31L21 34", "M36 31L27 34",
];
/** The pill drawn in lime: second line of the right page. */
const CURRENT = 3;

export function LmsMark({ size = 34, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <rect width="48" height="48" rx="12" fill="#101112" />
      {PILLS.map((d, index) => (
        <path key={d} pathLength={100} d={d} fill="none" stroke={index === CURRENT ? "#c6ff3d" : "#fff"} strokeWidth="5.6" strokeLinecap="round" />
      ))}
    </svg>
  );
}
