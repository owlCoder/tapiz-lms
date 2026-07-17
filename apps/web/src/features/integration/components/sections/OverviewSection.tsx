import { CheckCircle, Clock, GraduationCap, QrCode, Smartphone } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../../../landing/components/primitives/SectionHeader";
import { StatGrid } from "../primitives/StatGrid";
import { IntegrationCta } from "../primitives/IntegrationCta";

type GetCard = { title: string; items: string[] };
type Stat = { value: string; label: string };

const GET_ICONS = [QrCode, GraduationCap, Smartphone];

export function OverviewSection() {
  const { t } = useNamespace("integration");
  const cards = t("overview.get", { returnObjects: true }) as GetCard[];
  const stats = t("overview.stats", { returnObjects: true }) as Stat[];

  return (
    <article className="lp-integration-panel">
      <SectionHeader
        eyebrow={t("overview.pill")}
        title={`${t("overview.titlePrefix")} ${t("overview.titleHighlight")}`}
        description={t("overview.description")}
        align="center"
      />

      <div className="lp-integration-grid-2">
        <div className="lp-integration-card">
          <span className="lp-integration-card-icon" aria-hidden="true"><Clock size={20} /></span>
          <h3>{t("overview.problem.title")}</h3>
          <p>{t("overview.problem.body")}</p>
        </div>
        <div className="lp-integration-card is-primary">
          <span className="lp-integration-card-icon" aria-hidden="true"><CheckCircle size={20} /></span>
          <h3>{t("overview.approach.title")}</h3>
          <p>{t("overview.approach.body")}</p>
        </div>
      </div>

      <h2>{t("overview.getTitle")}</h2>
      <div className="lp-integration-grid-3">
        {cards.map((card, index) => {
          const Icon = GET_ICONS[index];
          return (
            <div key={card.title} className="lp-integration-card is-muted">
              <span className="lp-integration-card-icon" aria-hidden="true"><Icon size={20} /></span>
              <h3>{card.title}</h3>
              <ul>
                {card.items.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          );
        })}
      </div>

      <h2>{t("overview.statsTitle")}</h2>
      <StatGrid stats={stats} />

      <IntegrationCta
        title={t("overview.cta.title")}
        description={t("overview.cta.description")}
        buttonLabel={t("overview.cta.buttonLabel")}
        href={t("overview.cta.href")}
      />
    </article>
  );
}
