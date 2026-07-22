/*
 * Hand-authored flat 2-color editorial illustration (same technique as
 * HeroIllustration: ink line + rust fill only, no gradients/shading),
 * echoing the ecosystem hub-and-spoke motif from EcosystemSection — a
 * central hub node connected by hand-drawn lines to five satellite nodes.
 * Positioned where the Dribbble reference places its university building
 * illustration: large, right-aligned, anchoring the dark footer panel.
 */
export function FooterIllustration() {
  return (
    <svg
      className="lp-footer-illustration"
      viewBox="0 0 420 360"
      fill="none"
      role="img"
      aria-label=""
      aria-hidden="true"
    >
      {/* connecting lines, hub to satellites */}
      <path d="M210 180L96 96" stroke="#C4501C" strokeWidth={3} strokeLinecap="round" />
      <path d="M210 180L324 96" stroke="#C4501C" strokeWidth={3} strokeLinecap="round" />
      <path d="M210 180L70 210" stroke="#C4501C" strokeWidth={3} strokeLinecap="round" />
      <path d="M210 180L350 210" stroke="#C4501C" strokeWidth={3} strokeLinecap="round" />
      <path d="M210 180L210 306" stroke="#C4501C" strokeWidth={3} strokeLinecap="round" />

      {/* satellite nodes */}
      <rect x="66" y="66" width="60" height="60" rx="14" fill="#FFFFFF" stroke="#1B1712" strokeWidth={3} />
      <circle cx="96" cy="96" r="13" fill="#C4501C" />

      <rect x="294" y="66" width="60" height="60" rx="14" fill="#FFFFFF" stroke="#1B1712" strokeWidth={3} />
      <path d="M312 96h36M330 78v36" stroke="#1B1712" strokeWidth={3} strokeLinecap="round" />

      <rect x="30" y="180" width="60" height="60" rx="14" fill="#FFFFFF" stroke="#1B1712" strokeWidth={3} />
      <path d="M46 224l14-28 10 16 8-12 12 24" stroke="#1B1712" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />

      <rect x="320" y="180" width="60" height="60" rx="14" fill="#FFFFFF" stroke="#1B1712" strokeWidth={3} />
      <circle cx="350" cy="202" r="8" stroke="#1B1712" strokeWidth={3} />
      <path d="M334 232c4-10 12-16 16-16s12 6 16 16" stroke="#1B1712" strokeWidth={3} strokeLinecap="round" />

      <rect x="180" y="276" width="60" height="60" rx="14" fill="#FFFFFF" stroke="#1B1712" strokeWidth={3} />
      <path d="M196 320l14-32 14 32M202 308h24" stroke="#1B1712" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />

      {/* central hub node, largest, rust ring */}
      <circle cx="210" cy="180" r="46" fill="#FFFFFF" stroke="#1B1712" strokeWidth={3} />
      <circle cx="210" cy="180" r="46" stroke="#C4501C" strokeWidth={3} strokeDasharray="4 8" />
      <path d="M188 180a22 22 0 1 1 44 0 22 22 0 0 1-44 0Z" fill="#C4501C" />
    </svg>
  );
}
