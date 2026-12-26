import type { ReactNode } from "react";
import { CheckCircle } from "@tapizlabs/ui";
import { WeekStrip } from "../../../../shared/components/ui/WeekStrip";

interface CtaBandProps {
  title: string;
  text: string;
  actions: ReactNode;
  points?: string[];
}

/** The closing lime band: one next step, stated once. */
export function CtaBand({ title, text, actions, points }: CtaBandProps) {
  return (
    <section className="site-wrap site-section">
      <div className="site-cta">
        <div className="site-cta__text">
          <h2>{title}</h2>
          <p>{text}</p>
          {points ? (
            <ul>
              {points.map((point) => (
                <li key={point}>
                  <CheckCircle size={15} aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="site-actions">{actions}</div>
        <WeekStrip current={15} />
      </div>
    </section>
  );
}
