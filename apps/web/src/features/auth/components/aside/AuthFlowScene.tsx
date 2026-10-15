import { useEffect, useState, type CSSProperties } from "react";
import { BarChart, Clock, QrCode } from "@tapizlabs/ui";

export interface AuthFlowStep {
  title: string;
  description: string;
}

interface AuthFlowSceneProps {
  steps: AuthFlowStep[];
}

const CYCLE_MS = 3200;

/** Static pattern for the mini QR on the attendance card (1 = filled module). */
const QR_MODULES = [
  1, 1, 0, 1, 1,
  1, 0, 1, 0, 1,
  0, 1, 1, 1, 0,
  1, 0, 1, 0, 1,
  1, 1, 0, 1, 1,
];

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * The teaching flow in three cards (schedule, QR attendance, scores) joined by a progress rail,
 * echoing the stepper under the landing hero mockup. The active step advances on its own; with
 * reduced motion it stays on the first step and nothing moves.
 */
export function AuthFlowScene({ steps }: AuthFlowSceneProps) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion() || steps.length < 2) return;
    const id = window.setInterval(() => setActive((value) => (value + 1) % steps.length), CYCLE_MS);
    return () => window.clearInterval(id);
  }, [steps.length]);

  const visuals = [
    <div key="schedule" className="auth-flow-visual">
      <span className="auth-flow-figure">08:15</span>
      <span className="auth-flow-line auth-flow-line-long" />
      <span className="auth-flow-line auth-flow-line-short" />
    </div>,
    <div key="qr" className="auth-flow-visual auth-flow-visual-qr">
      <span className="auth-flow-qr" aria-hidden="true">
        {QR_MODULES.map((on, i) => <i key={i} className={on ? "is-on" : undefined} />)}
      </span>
      <span className="auth-flow-figure auth-flow-figure-sm">61 / 64</span>
    </div>,
    <div key="scores" className="auth-flow-visual">
      <span className="auth-flow-figure">72<small>/100</small></span>
      <span className="auth-flow-meter"><i /></span>
    </div>,
  ];
  const icons = [<Clock key="c" size={15} />, <QrCode key="q" size={15} />, <BarChart key="b" size={15} />];

  return (
    <div className="auth-flow" aria-hidden="true">
      <div className="auth-flow-cards">
        {steps.slice(0, 3).map((step, index) => (
          <div
            key={step.title}
            className={`auth-flow-card${index === active ? " is-active" : ""}`}
            style={{ "--card-index": index } as CSSProperties}
          >
            <div className="auth-flow-card-top">
              <span className="auth-flow-icon">{icons[index]}</span>
              <span className="auth-flow-step-no">0{index + 1}</span>
            </div>
            {visuals[index]}
            <p className="auth-flow-title">{step.title}</p>
            <p className="auth-flow-desc">{step.description}</p>
          </div>
        ))}
      </div>

      <div className="auth-flow-rail" style={{ "--rail-progress": active / Math.max(1, Math.min(3, steps.length) - 1) } as CSSProperties}>
        <span className="auth-flow-rail-fill" />
        {steps.slice(0, 3).map((step, index) => (
          <span key={step.title} className={`auth-flow-node${index <= active ? " is-reached" : ""}${index === active ? " is-current" : ""}`} />
        ))}
      </div>
    </div>
  );
}
