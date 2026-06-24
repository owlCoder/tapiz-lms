import { BarChart, Calendar, QrCode, Table } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../primitives/SectionHeader";

export function OperationsSection() {
  const { t } = useNamespace("landing");
  const cards = t("operations.cards", { returnObjects: true }) as Array<{ title: string; body: string }>;
  const icons = [<Calendar size={20} />, <QrCode size={20} />, <Table size={20} />, <BarChart size={20} />];

  return (
    <section className="lp-section lp-ops-section">
      <div className="lp-container lp-ops-layout">
        <SectionHeader eyebrow={t("operations.eyebrow")} title={t("operations.title")} description={t("operations.description")} />
        <div className="lp-ops-grid">
          {cards.map((card, index) => (
            <article key={card.title} className="lp-ops-card">
              <span>{icons[index]}</span>
              <h3>{card.title}</h3>
              <p>{card.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
