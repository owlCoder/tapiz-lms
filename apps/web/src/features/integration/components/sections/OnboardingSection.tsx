import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../../../landing/components/primitives/SectionHeader";
import { IntegrationCta } from "../primitives/IntegrationCta";

type TimelineItem = { when: string; what: string; body: string };
type NeedGroup = { title: string; items: string[] };

export function OnboardingSection() {
  const { t } = useNamespace("integration");
  const timeline = t("onboarding.timeline", { returnObjects: true }) as TimelineItem[];
  const needBefore = t("onboarding.needBefore", { returnObjects: true }) as NeedGroup;
  const needNot = t("onboarding.needNot", { returnObjects: true }) as NeedGroup;

  return (
    <article className="lp-integration-panel">
      <SectionHeader eyebrow={t("onboarding.pill")} title={t("onboarding.title")} description={t("onboarding.description")} align="center" />

      <h2>{t("onboarding.timelineTitle")}</h2>
      <ul className="lp-integration-timeline">
        {timeline.map((item) => (
          <li key={item.when}>
            <div className="lp-integration-timeline-when">{item.when}</div>
            <div className="lp-integration-timeline-what">{item.what}</div>
            <p>{item.body}</p>
          </li>
        ))}
      </ul>

      <h2>{t("onboarding.needTitle")}</h2>
      <div className="lp-integration-grid-2">
        <div className="lp-integration-card is-muted">
          <h3>{needBefore.title}</h3>
          <ul>{needBefore.items.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
        <div className="lp-integration-card is-muted">
          <h3>{needNot.title}</h3>
          <ul>{needNot.items.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
      </div>

      <h2>{t("onboarding.midSemesterTitle")}</h2>
      <p className="lp-integration-footnote">{t("onboarding.midSemesterBody")}</p>

      <IntegrationCta
        title={t("onboarding.cta.title")}
        description={t("onboarding.cta.description")}
        buttonLabel={t("onboarding.cta.buttonLabel")}
        href={t("onboarding.cta.href")}
      />
    </article>
  );
}
