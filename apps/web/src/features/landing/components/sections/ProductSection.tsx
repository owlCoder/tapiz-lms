import type { ReactNode } from "react";
import { BarChart, Calendar, FileText, QrCode, Shield, Table } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../primitives/SectionHeader";

type FeatureCard = { label: string; title: string; body: string; icon: ReactNode; tone?: "accent" | "signal" | "plain" };

export function ProductSection() {
  const { t } = useNamespace("landing");

  const cards: FeatureCard[] = [
    { icon: <QrCode size={21} />, label: t("features.assistants.qr.label"), title: t("features.assistants.qr.title"), body: t("features.assistants.qr.body"), tone: "accent" },
    { icon: <Table size={21} />, label: t("features.assistants.scores.label"), title: t("features.assistants.scores.title"), body: t("features.assistants.scores.body") },
    { icon: <BarChart size={21} />, label: t("features.assistants.analytics.label"), title: t("features.assistants.analytics.title"), body: t("features.assistants.analytics.body"), tone: "signal" },
    { icon: <Calendar size={21} />, label: t("features.assistants.calendar.label"), title: t("features.assistants.calendar.title"), body: t("features.assistants.calendar.body") },
    { icon: <Shield size={21} />, label: t("features.security.twofa.label"), title: t("features.security.twofa.title"), body: t("features.security.twofa.body") },
    { icon: <FileText size={21} />, label: t("features.security.audit.label"), title: t("features.security.audit.title"), body: t("features.security.audit.body") },
  ];

  return (
    <section id="product" className="lp-section lp-product-section">
      <div className="lp-container">
        <SectionHeader eyebrow={t("features.kicker")} title={t("features.headline")} description={t("features.description")} align="center" />
        <div className="lp-feature-grid">
          {cards.map((card, index) => (
            <article key={card.title} className={`lp-feature-card ${card.tone ? `is-${card.tone}` : ""}`}>
              <div className="lp-feature-icon">{card.icon}</div>
              <span className="lp-card-index">{String(index + 1).padStart(2, "0")}</span>
              <small>{card.label}</small>
              <h3>{card.title}</h3>
              <p>{card.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
