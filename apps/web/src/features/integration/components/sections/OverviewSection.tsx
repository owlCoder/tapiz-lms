import { CheckCircle, Clock, GraduationCap, Layers, QrCode, Smartphone } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionTitle } from "../../../landing";

type GetCard = { title: string; items: string[] };

const GET_ICONS = [QrCode, GraduationCap, Smartphone];

export function OverviewSection() {
  const { t } = useNamespace("integration");
  const cards = t("overview.get", { returnObjects: true }) as GetCard[];

  return (
    <article className="lp-integration-panel">
      <SectionTitle icon={<Layers size={13} />}
        eyebrow={t("overview.pill")}
        title={`${t("overview.titlePrefix")} ${t("overview.titleHighlight")}`}
        text={t("overview.description")}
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
    </article>
  );
}
