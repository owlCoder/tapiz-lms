/* In-card corner glyphs (top-left quote mark, bottom-right star) — distinct
   from the shared low-opacity section background glyphs (ThematicGlyphs):
   these sit directly on the white testimonial card, slightly bolder,
   marking it as a review. */
function QuoteMarkGlyph() {
  return (
    <svg viewBox="0 0 48 48" fill="none">
      <path
        d="M6 28c0-9 6-15 14-17l2 5c-6 2-9 6-9 11h9v13H6V28Zm22 0c0-9 6-15 14-17l2 5c-6 2-9 6-9 11h9v13H28V28Z"
        fill="var(--lp-rust)"
      />
    </svg>
  );
}

function StarGlyph() {
  return (
    <svg viewBox="0 0 48 48" fill="none">
      <path
        d="M24 5l5.4 12.2L42 19l-9 9.4L35 42l-11-6.6L13 42l2-13.6L6 19l12.6-1.8L24 5Z"
        stroke="var(--lp-text)"
        strokeWidth={3}
        strokeLinejoin="round"
        fill="var(--lp-surface)"
      />
      <circle cx="24" cy="24" r="4" fill="var(--lp-rust)" />
    </svg>
  );
}

export function TrustCardQuoteMark({ className }: { className: string }) {
  return (
    <span className={className} aria-hidden="true">
      <QuoteMarkGlyph />
    </span>
  );
}

export function TrustCardStar({ className }: { className: string }) {
  return (
    <span className={className} aria-hidden="true">
      <StarGlyph />
    </span>
  );
}
