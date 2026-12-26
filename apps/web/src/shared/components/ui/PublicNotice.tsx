import type { ReactNode } from "react";

interface PublicNoticeProps {
  icon: ReactNode;
  title: string;
  message: string;
  tone?: "neutral" | "warning" | "error" | "success";
  action?: ReactNode;
  stepsTitle?: string;
  steps?: ReadonlyArray<{ icon: ReactNode; text: string }>;
}

/** The single card a shared-link page shows when there is nothing to fill in or read yet. */
export function PublicNotice({ icon, title, message, tone = "neutral", action, stepsTitle, steps }: PublicNoticeProps) {
  return (
    <section className="share-notice">
      <div className="share-notice__head">
        <span className={`share-notice__icon is-${tone}`} aria-hidden="true">{icon}</span>
        <h1>{title}</h1>
        <p>{message}</p>
        {action ? <div>{action}</div> : null}
      </div>
      {steps ? (
        <div className="share-notice__steps">
          <h2>{stepsTitle}</h2>
          <ol>
            {steps.map((step) => (
              <li key={step.text}>
                <span aria-hidden="true">{step.icon}</span>
                {step.text}
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </section>
  );
}
