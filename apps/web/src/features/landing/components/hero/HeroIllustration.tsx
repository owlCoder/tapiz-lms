import type { CSSProperties } from "react";

type DashStyle = CSSProperties & { "--dash"?: number };

function dash(value: number): DashStyle {
  return { "--dash": value };
}

/*
 * Hand-authored flat 2-color editorial illustration (open notebook/gradebook
 * motif): ink line (#1B1712) + rust fill (#C4501C) only, no gradients or
 * shading, geometric/simplified. Paths marked `data-draw` get a one-time
 * stroke-dashoffset "draw on" transition on mount via `.lp-hero.is-loaded`
 * in effects.css (see Hero.tsx for the mount-gate).
 */
export function HeroIllustration() {
  return (
    <svg
      className="lp-hero-illustration"
      viewBox="0 0 420 360"
      fill="none"
      role="img"
      aria-label=""
      aria-hidden="true"
    >
      {/* open notebook spread */}
      <path d="M40 60L206 46V300L40 314V60Z" fill="#FFFFFF" stroke="#1B1712" strokeWidth={3} strokeLinejoin="round" />
      <path d="M206 46L380 60V314L206 300V46Z" fill="#FFFFFF" stroke="#1B1712" strokeWidth={3} strokeLinejoin="round" />
      <path d="M206 46V300" stroke="#1B1712" strokeWidth={3} strokeLinecap="round" />

      {/* left page: ruled lines */}
      <path data-draw d="M62 100H180" stroke="#1B1712" strokeWidth={2.5} strokeLinecap="round" style={dash(130)} />
      <path data-draw d="M62 124H180" stroke="#1B1712" strokeWidth={2.5} strokeLinecap="round" style={dash(130)} />
      <path data-draw d="M62 148H150" stroke="#1B1712" strokeWidth={2.5} strokeLinecap="round" style={dash(100)} />

      {/* left page: rust checkbox marks */}
      <rect x="62" y="180" width="16" height="16" rx="3" stroke="#C4501C" strokeWidth={2.5} />
      <path d="M65 188l4 4 8-9" stroke="#C4501C" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      <path data-draw d="M90 188H176" stroke="#1B1712" strokeWidth={2.5} strokeLinecap="round" style={dash(100)} />

      <rect x="62" y="210" width="16" height="16" rx="3" stroke="#C4501C" strokeWidth={2.5} />
      <path d="M65 218l4 4 8-9" stroke="#C4501C" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      <path data-draw d="M90 218H160" stroke="#1B1712" strokeWidth={2.5} strokeLinecap="round" style={dash(90)} />

      <rect x="62" y="240" width="16" height="16" rx="3" fill="#C4501C" stroke="#C4501C" strokeWidth={2.5} />
      <path data-draw d="M90 248H172" stroke="#1B1712" strokeWidth={2.5} strokeLinecap="round" style={dash(100)} />

      {/* right page: rust bar chart (attendance-style) */}
      <path data-draw d="M232 260V150" stroke="#1B1712" strokeWidth={2.5} strokeLinecap="round" style={dash(130)} />
      <path data-draw d="M232 260H352" stroke="#1B1712" strokeWidth={2.5} strokeLinecap="round" style={dash(130)} />
      <rect x="246" y="210" width="18" height="50" rx="2" fill="#C4501C" />
      <rect x="276" y="180" width="18" height="80" rx="2" fill="#C4501C" />
      <rect x="306" y="196" width="18" height="64" rx="2" fill="#C4501C" />
      <rect x="336" y="168" width="18" height="92" rx="2" fill="#C4501C" />

      {/* right page: circled score badge */}
      <circle cx="292" cy="100" r="26" stroke="#1B1712" strokeWidth={3} />
      <text x="292" y="107" textAnchor="middle" fontFamily="Fraunces, serif" fontSize="20" fontWeight={600} fill="#1B1712">A</text>

      {/* floating pencil accent, top-left */}
      <path d="M44 30L60 14L70 24L54 40L42 42L44 30Z" fill="#C4501C" stroke="#1B1712" strokeWidth={2.5} strokeLinejoin="round" />
    </svg>
  );
}
