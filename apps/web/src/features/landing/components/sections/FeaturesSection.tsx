import type { CSSProperties, ReactNode } from "react";
import { BarChart, FileText, Layers, QrCode } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useRevealOnView } from "../../hooks/useRevealOnView";
import { SectionHeader } from "../primitives/SectionHeader";
import { LandingButton } from "../primitives/LandingButton";

type FeatureRow = { title: string; body: string; icon: ReactNode; visualIcon: ReactNode };

export function FeaturesSection() {
  const { t } = useNamespace("landing");
  const { ref, isVisible } = useRevealOnView<HTMLUListElement>();

  const rows: FeatureRow[] = [
    { icon: <QrCode size={26} />, visualIcon: <QrCode size={36} />, title: t("features.account.title"), body: t("features.account.body") },
    { icon: <FileText size={26} />, visualIcon: <FileText size={36} />, title: t("features.billing.title"), body: t("features.billing.body") },
    { icon: <BarChart size={26} />, visualIcon: <BarChart size={36} />, title: t("features.security.title"), body: t("features.security.body") },
    { icon: <Layers size={26} />, visualIcon: <Layers size={36} />, title: t("features.sync.title"), body: t("features.sync.body") },
  ];

  return (
    <section id="features" className="lp-section lp-features-section">
      <div className="lp-container">
        <SectionHeader eyebrow={t("features.kicker")} title={t("features.headline")} description={t("features.description")} align="center" />
        <ul ref={ref} className={`lp-stack-list${isVisible ? " lp-reveal-visible" : ""}`}>
          {rows.map((row, index) => (
            <li
              key={row.title}
              className="lp-stack-card lp-reveal-stagger"
              style={{ "--reveal-index": index } as CSSProperties}
            >
              <div className="lp-stack-card-copy">
                <span className="lp-stack-card-icon" aria-hidden="true">{row.icon}</span>
                <h3>{row.title}</h3>
                <p>{row.body}</p>
                <LandingButton href={index === 3 ? "#ecosystem" : "/integration"} variant="secondary">{t("features.learnMore")}</LandingButton>
              </div>
              <div className="lp-stack-card-visual" aria-hidden="true">
                <span className="lp-stack-card-visual-icon">{row.visualIcon}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
