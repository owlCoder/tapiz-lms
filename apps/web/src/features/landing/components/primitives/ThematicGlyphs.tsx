/*
 * Shared flat ink+rust glyph set (QR square, checklist, grade badge, bar
 * trend, pencil, check) — same technique as HeroIllustration, reused as
 * low-opacity background decoration across Hero/Trust/Features so the
 * whole page's decoration echoes what the product does, instead of each
 * section inventing its own generic circles/swooshes. Each section wraps
 * these in its own positioned <span className="lp-{section}-bg-glyph-N">
 * wrapper so placement stays section-specific while the artwork is shared.
 */
function QrGlyph() {
  return (
    <svg viewBox="0 0 48 48" fill="none">
      <rect x="4" y="4" width="16" height="16" rx="2" stroke="var(--lp-text)" strokeWidth={3} />
      <rect x="9" y="9" width="6" height="6" fill="var(--lp-rust)" />
      <rect x="28" y="4" width="16" height="16" rx="2" stroke="var(--lp-text)" strokeWidth={3} />
      <rect x="33" y="9" width="6" height="6" fill="var(--lp-rust)" />
      <rect x="4" y="28" width="16" height="16" rx="2" stroke="var(--lp-text)" strokeWidth={3} />
      <rect x="9" y="33" width="6" height="6" fill="var(--lp-rust)" />
      <rect x="30" y="30" width="6" height="6" fill="var(--lp-text)" />
      <rect x="40" y="30" width="4" height="4" fill="var(--lp-text)" />
      <rect x="30" y="40" width="4" height="4" fill="var(--lp-text)" />
      <rect x="38" y="38" width="6" height="6" fill="var(--lp-rust)" />
    </svg>
  );
}

function ChecklistGlyph() {
  return (
    <svg viewBox="0 0 48 48" fill="none">
      <rect x="4" y="4" width="40" height="40" rx="6" stroke="var(--lp-text)" strokeWidth={3} />
      <rect x="12" y="14" width="10" height="10" rx="2" stroke="var(--lp-rust)" strokeWidth={2.5} />
      <path d="M14.5 19l3 3 5-6" stroke="var(--lp-rust)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M27 19h11" stroke="var(--lp-text)" strokeWidth={2.5} strokeLinecap="round" />
      <rect x="12" y="30" width="10" height="10" rx="2" fill="var(--lp-rust)" />
      <path d="M27 35h11" stroke="var(--lp-text)" strokeWidth={2.5} strokeLinecap="round" />
    </svg>
  );
}

function GradeBadgeGlyph() {
  return (
    <svg viewBox="0 0 48 48" fill="none">
      <circle cx="24" cy="24" r="20" stroke="var(--lp-text)" strokeWidth={3} />
      <text x="24" y="31" textAnchor="middle" fontFamily="Fraunces, serif" fontSize="20" fontWeight={600} fill="var(--lp-rust)">A</text>
    </svg>
  );
}

function TrendGlyph() {
  return (
    <svg viewBox="0 0 48 48" fill="none">
      <path d="M4 40V8" stroke="var(--lp-text)" strokeWidth={3} strokeLinecap="round" />
      <path d="M4 40h40" stroke="var(--lp-text)" strokeWidth={3} strokeLinecap="round" />
      <rect x="10" y="26" width="7" height="14" rx="1.5" fill="var(--lp-rust)" />
      <rect x="21" y="16" width="7" height="24" rx="1.5" fill="var(--lp-rust)" />
      <rect x="32" y="21" width="7" height="19" rx="1.5" fill="var(--lp-rust)" />
    </svg>
  );
}

function PencilGlyph() {
  return (
    <svg viewBox="0 0 48 48" fill="none">
      <path d="M8 40l4-14L34 4l6 6-22 22-14 4z" stroke="var(--lp-text)" strokeWidth={3} strokeLinejoin="round" fill="var(--lp-surface)" />
      <path d="M28 10l6 6" stroke="var(--lp-rust)" strokeWidth={3} strokeLinecap="round" />
    </svg>
  );
}

function CheckGlyph() {
  return (
    <svg viewBox="0 0 48 48" fill="none">
      <circle cx="24" cy="24" r="20" fill="var(--lp-rust)" />
      <path d="M14 24l7 7 13-14" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export const THEMATIC_GLYPHS = [QrGlyph, ChecklistGlyph, GradeBadgeGlyph, TrendGlyph, PencilGlyph, CheckGlyph];

export function ThematicBgGlyphs({ sectionClass }: { sectionClass: string }) {
  return (
    <>
      {THEMATIC_GLYPHS.map((Glyph, index) => (
        <span key={index} className={`${sectionClass}-bg-glyph ${sectionClass}-bg-glyph-${index + 1}`} aria-hidden="true">
          <Glyph />
        </span>
      ))}
    </>
  );
}
