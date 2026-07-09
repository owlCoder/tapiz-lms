import type { CSSProperties, ReactNode } from "react";
import { CreditCard, RefreshCw, Shield, User } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../primitives/SectionHeader";
import { LandingButton } from "../primitives/LandingButton";

type FeatureRow = { title: string; body: string; icon: ReactNode; visualIcon: ReactNode };

export function FeaturesSection() {
  const { t } = useNamespace("landing");

  const rows: FeatureRow[] = [
    { icon: <User size={32} />, visualIcon: <User size={40} />, title: t("features.account.title"), body: t("features.account.body") },
    { icon: <CreditCard size={32} />, visualIcon: <CreditCard size={40} />, title: t("features.billing.title"), body: t("features.billing.body") },
    { icon: <Shield size={32} />, visualIcon: <Shield size={40} />, title: t("features.security.title"), body: t("features.security.body") },
    { icon: <RefreshCw size={32} />, visualIcon: <RefreshCw size={40} />, title: t("features.sync.title"), body: t("features.sync.body") },
  ];

  return (
    <section id="features" className="lp-section lp-features-section">
      <div className="lp-container">
        <SectionHeader eyebrow={t("features.kicker")} title={t("features.headline")} description={t("features.description")} align="center" />
        <ul className="lp-stack-list">
          {rows.map((row, index) => (
            <li key={row.title} className="lp-stack-card" style={{ "--index": index + 1 } as CSSProperties}>
              <div className="lp-stack-card-copy">
                <span className="lp-stack-card-icon" aria-hidden="true">{row.icon}</span>
                <h3>{row.title}</h3>
                <p>{row.body}</p>
                <LandingButton href="#ecosystem" variant="secondary">{t("features.learnMore")}</LandingButton>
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
