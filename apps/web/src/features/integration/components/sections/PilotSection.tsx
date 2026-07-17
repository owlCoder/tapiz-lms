import { Check } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../../../landing/components/primitives/SectionHeader";
import { IntegrationCta } from "../primitives/IntegrationCta";

type DetailRow = { label: string; value: string };
type WorkGroup = { title: string; items: string[] };
type Metric = { label: string; value: string };

export function PilotSection() {
  const { t } = useNamespace("integration");
  const details = t("pilot.details", { returnObjects: true }) as DetailRow[];
  const weDo = t("pilot.weDo", { returnObjects: true }) as WorkGroup;
  const youDo = t("pilot.youDo", { returnObjects: true }) as WorkGroup;
  const metrics = t("pilot.successMetrics", { returnObjects: true }) as Metric[];

  return (
    <article className="lp-integration-panel">
      <SectionHeader eyebrow={t("pilot.pill")} title={t("pilot.title")} description={t("pilot.description")} align="center" />

      <h2>{t("pilot.detailsTitle")}</h2>
      <dl className="lp-integration-detail-list">
        {details.map((detail) => (
          <div key={detail.label}>
            <dt>{detail.label}</dt>
            <dd>{detail.value}</dd>
          </div>
        ))}
      </dl>

      <h2>{t("pilot.divisionTitle")}</h2>
      <div className="lp-integration-grid-2">
        <div className="lp-integration-card is-primary">
          <h3>{weDo.title}</h3>
          <ul>{weDo.items.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
        <div className="lp-integration-card">
          <h3>{youDo.title}</h3>
          <ul>{youDo.items.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
      </div>

      <h2>{t("pilot.successTitle")}</h2>
      <p className="lp-integration-footnote">{t("pilot.successIntro")}</p>
      <ul className="lp-integration-check-list">
        {metrics.map((metric) => (
          <li key={metric.label}>
            <Check size={14} aria-hidden="true" />
            <span><strong>{metric.label}:</strong> {metric.value}</span>
          </li>
        ))}
      </ul>
      <p className="lp-integration-footnote">{t("pilot.successFootnote")}</p>

      <h2>{t("pilot.afterTitle")}</h2>
      <div className="lp-integration-card is-muted">
        <p>{t("pilot.afterBody")}</p>
      </div>

      <IntegrationCta
        title={t("pilot.cta.title")}
        description={t("pilot.cta.description")}
        buttonLabel={t("pilot.cta.buttonLabel")}
        href={t("pilot.cta.href")}
      />
    </article>
  );
}
