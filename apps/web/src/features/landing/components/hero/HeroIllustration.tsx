import type { CSSProperties } from "react";

type DashStyle = CSSProperties & { "--dash"?: number };

function dash(value: number): DashStyle {
  return { "--dash": value };
}

type BarStyle = CSSProperties & { "--bar-delay"?: string };

function barDelay(delay: string): BarStyle {
  return { "--bar-delay": delay };
}

const PAPER = "#ffffff";
const INK = "#1b1712";

/*
 * Hand-authored flat 2-color editorial illustration (open notebook/gradebook
 * motif), widened into a small "product ecosystem" scene so every clause of
 * the hero description reads visually, not just attendance+grades:
 *  - notebook + checkboxes + bar chart = prisustvo, bodovanje, analitika
 *  - document badge (top-left)        = materijali
 *  - bell badge (top-right)           = objave
 *  - quiz/questionnaire badge (bottom-left) = kvizovi
 *  - phone badge (bottom-right)       = Android aplikacija / brze akcije
 * All four satellite badges use the same flat white-card + ink-line + rust-
 * accent technique as the notebook itself so the scene reads as one
 * consistent illustration, not mismatched clip-art.
 *
 * The paper/badge cards are fixed white with fixed dark ink lines regardless
 * of theme — they read as physical objects, not UI surfaces, so they must
 * not follow --lp-surface/--lp-text into the dark palette (which would make
 * them the same near-black as the page background and erase the line art).
 * Only the rust/accent marks (checkboxes, bar chart, pencil, cursor, badge
 * icons) use var(--lp-rust) so they still track the active palette.
 *
 * The ruled lines still get the existing one-shot "draw on" transition on
 * `.lp-hero.is-loaded` mount (see Hero.tsx). On top of that, once loaded, a
 * slow automatic loop plays on its own (no user interaction required): a
 * cursor glides down to the third checkbox, "clicks" it, the checkbox fills
 * in, holds for a beat, then unchecks and the cursor glides back up to start
 * over — a single smooth, slow, endlessly-repeating demonstration of the
 * product's attendance-marking action (see effects.css
 * `lpHeroCursorLoop`/`lpHeroCheckLoop` keyframes for the timing).
 */
export function HeroIllustration() {
  return (
    <svg
      className="lp-hero-illustration"
      viewBox="0 0 460 400"
      fill="none"
      role="img"
      aria-label=""
      aria-hidden="true"
    >
      {/* open notebook spread */}
      <path d="M50 80L216 66V320L50 334V80Z" fill={PAPER} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d="M216 66L390 80V334L216 320V66Z" fill={PAPER} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <path d="M216 66V320" stroke={INK} strokeWidth={3} strokeLinecap="round" />

      {/* left page: ruled lines */}
      <path data-draw d="M72 120H190" stroke={INK} strokeWidth={2.5} strokeLinecap="round" style={dash(130)} />
      <path data-draw d="M72 144H190" stroke={INK} strokeWidth={2.5} strokeLinecap="round" style={dash(130)} />
      <path data-draw d="M72 168H160" stroke={INK} strokeWidth={2.5} strokeLinecap="round" style={dash(100)} />

      {/* left page: rust checkbox marks, first two always checked */}
      <rect x="72" y="200" width="16" height="16" rx="3" stroke="var(--lp-rust)" strokeWidth={2.5} />
      <path d="M75 208l4 4 8-9" stroke="var(--lp-rust)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      <path data-draw d="M100 208H186" stroke={INK} strokeWidth={2.5} strokeLinecap="round" style={dash(100)} />

      <rect x="72" y="230" width="16" height="16" rx="3" stroke="var(--lp-rust)" strokeWidth={2.5} />
      <path d="M75 238l4 4 8-9" stroke="var(--lp-rust)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      <path data-draw d="M100 238H170" stroke={INK} strokeWidth={2.5} strokeLinecap="round" style={dash(90)} />

      {/* third checkbox: the one the looping cursor demonstrates clicking */}
      <rect className="lp-hero-check-box" x="72" y="260" width="16" height="16" rx="3" stroke="var(--lp-rust)" strokeWidth={2.5} />
      <path className="lp-hero-check-mark" d="M75 268l4 4 8-9" fill="none" stroke="var(--lp-rust)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      <path data-draw d="M100 268H182" stroke={INK} strokeWidth={2.5} strokeLinecap="round" style={dash(100)} />

      {/* cursor: slow endless loop, glides in, "clicks", glides back out */}
      <g className="lp-hero-cursor">
        <path d="M0 0L0 15L4 11.5L6.5 17L9 15.7L6.5 10.5L11.5 10.3L0 0Z" fill={INK} stroke={PAPER} strokeWidth={1} strokeLinejoin="round" />
      </g>

      {/* right page: rust bar chart (attendance-style) */}
      <path data-draw d="M242 280V170" stroke={INK} strokeWidth={2.5} strokeLinecap="round" style={dash(130)} />
      <path data-draw d="M242 280H362" stroke={INK} strokeWidth={2.5} strokeLinecap="round" style={dash(130)} />
      <rect className="lp-hero-chart-bar" x="256" y="230" width="18" height="50" rx="2" fill="var(--lp-rust)" style={barDelay("0s")} />
      <rect className="lp-hero-chart-bar" x="286" y="200" width="18" height="80" rx="2" fill="var(--lp-rust)" style={barDelay("0.35s")} />
      <rect className="lp-hero-chart-bar" x="316" y="216" width="18" height="64" rx="2" fill="var(--lp-rust)" style={barDelay("0.7s")} />
      <rect className="lp-hero-chart-bar" x="346" y="188" width="18" height="92" rx="2" fill="var(--lp-rust)" style={barDelay("1.05s")} />

      {/* right page: circled score badge */}
      <circle cx="302" cy="120" r="26" stroke={INK} strokeWidth={3} />
      <text x="302" y="127" textAnchor="middle" fontFamily="Fraunces, serif" fontSize="20" fontWeight={600} fill={INK}>A</text>

      {/* satellite badge: materijali (document + lines) — top-left */}
      <g>
        <rect x="18" y="18" width="52" height="60" rx="8" fill={PAPER} stroke={INK} strokeWidth={2.5} />
        <path d="M29 34h30M29 46h30M29 58h20" stroke="var(--lp-rust)" strokeWidth={2.5} strokeLinecap="round" />
      </g>

      {/* satellite badge: objave (bell) — top-right */}
      <g>
        <circle cx="422" cy="46" r="30" fill={PAPER} stroke={INK} strokeWidth={2.5} />
        <path d="M422 30a10 10 0 0 1 10 10v6l4 8h-28l4-8v-6a10 10 0 0 1 10-10Z" fill="none" stroke="var(--lp-rust)" strokeWidth={2.5} strokeLinejoin="round" />
        <path d="M417 58a5 5 0 0 0 10 0" stroke="var(--lp-rust)" strokeWidth={2.5} strokeLinecap="round" />
      </g>

      {/* satellite badge: kvizovi (questionnaire) — bottom-left */}
      <g>
        <rect x="14" y="308" width="56" height="60" rx="8" fill={PAPER} stroke={INK} strokeWidth={2.5} />
        <circle cx="30" cy="326" r="6" fill="none" stroke="var(--lp-rust)" strokeWidth={2.2} />
        <path d="M27.5 326l1.8 1.8L33 324" stroke="var(--lp-rust)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M42 326h20" stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
        <circle cx="30" cy="346" r="6" fill="var(--lp-rust)" />
        <path d="M42 346h20" stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
      </g>

      {/* satellite badge: Android brze akcije (phone) — bottom-right */}
      <g>
        <rect x="392" y="298" width="44" height="72" rx="9" fill={PAPER} stroke={INK} strokeWidth={2.5} />
        <path d="M400 310h28" stroke={INK} strokeWidth={2} strokeLinecap="round" />
        <rect x="405" y="322" width="18" height="18" rx="3" fill="var(--lp-rust)" />
        <path d="M410 331l4 4 7-8" stroke={PAPER} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="414" cy="358" r="3" fill="none" stroke={INK} strokeWidth={2} />
      </g>

      {/* floating pencil accent, top-left of notebook */}
      <path d="M54 50L70 34L80 44L64 60L52 62L54 50Z" fill="var(--lp-rust)" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
    </svg>
  );
}
