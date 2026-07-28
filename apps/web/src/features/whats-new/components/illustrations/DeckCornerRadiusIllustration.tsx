/**
 * Corner rounding: the same element at three radii, with the slider that drives
 * it. The right-hand card is an image, since rounding now covers images too.
 */
export function DeckCornerRadiusIllustration() {
  return (
    <svg width="640" height="360" viewBox="0 0 640 360" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full rounded-lg border border-border">
      <rect width="640" height="360" rx="16" fill="var(--tapiz-bg-surface)" />
      <rect x="24" y="24" width="592" height="312" rx="12" fill="var(--tapiz-bg-surface-muted)" />

      {/* Three samples: square, softened, fully rounded */}
      <rect x="56" y="72" width="128" height="112" rx="2" fill="var(--color-primary-300)" fillOpacity="0.16" stroke="var(--color-primary-300)" strokeWidth="2" />
      <rect x="212" y="72" width="128" height="112" rx="18" fill="var(--color-primary-300)" fillOpacity="0.28" stroke="var(--color-primary-300)" strokeWidth="2" />
      <rect x="368" y="72" width="128" height="112" rx="40" fill="var(--color-primary-300)" fillOpacity="0.42" stroke="var(--color-primary-300)" strokeWidth="2" />

      {/* Image element with rounded corners — the newly supported case */}
      <rect x="524" y="72" width="60" height="112" rx="20" fill="var(--color-signal-400)" fillOpacity="0.16" stroke="var(--color-signal-400)" strokeWidth="2" />
      <circle cx="545" cy="104" r="9" fill="var(--color-signal-400)" fillOpacity="0.7" />
      <path d="M530 158 l20 -26 14 17 10 -11 10 20 z" fill="var(--color-signal-400)" fillOpacity="0.55" />

      {/* Radius slider */}
      <rect x="56" y="232" width="440" height="6" rx="3" fill="var(--color-border)" />
      <rect x="56" y="232" width="286" height="6" rx="3" fill="var(--color-primary-300)" />
      <circle cx="342" cy="235" r="13" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-primary-300)" strokeWidth="3" />

      {/* Slider label and value readout */}
      <rect x="56" y="204" width="104" height="8" rx="4" fill="var(--color-border-hi)" />
      <rect x="524" y="222" width="60" height="26" rx="7" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-border)" />
      <rect x="538" y="232" width="32" height="6" rx="3" fill="var(--color-border-hi)" />

      {/* Tick marks under the track, echoing the three samples above */}
      <rect x="118" y="256" width="4" height="12" rx="2" fill="var(--color-border)" />
      <rect x="274" y="256" width="4" height="12" rx="2" fill="var(--color-border)" />
      <rect x="430" y="256" width="4" height="12" rx="2" fill="var(--color-border)" />

      {/* Caption lines */}
      <rect x="56" y="292" width="212" height="8" rx="4" fill="var(--color-border-hi)" />
      <rect x="56" y="310" width="150" height="6" rx="3" fill="var(--color-border)" />
    </svg>
  );
}
