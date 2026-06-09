import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../primitives/SectionHeader";

export function WorkflowSection() {
  const { t } = useNamespace("landing");
  const steps = t("workflow.steps", { returnObjects: true }) as Array<{ title: string; body: string }>;

  return (
    <section id="features" className="lp-section lp-workflow-section">
      <div className="lp-container">
        <SectionHeader eyebrow={t("workflow.eyebrow")} title={t("workflow.title")} description={t("workflow.description")} align="center" />
        <div className="lp-workflow-matrix">
          {steps.map((step, index) => (
            <article key={step.title} className="lp-workflow-card">
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
