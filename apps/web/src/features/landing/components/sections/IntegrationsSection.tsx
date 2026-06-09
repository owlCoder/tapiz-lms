import { Book, Database, FileText, Globe, LockIcon, Server } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../primitives/SectionHeader";
import { LandingButton } from "../primitives/LandingButton";

export function IntegrationsSection() {
  const { t } = useNamespace("landing");
  const integrations = t("integrations.cards", { returnObjects: true }) as Array<{ title: string; body: string }>;
  const icons = [<Globe size={18} />, <FileText size={18} />, <Database size={18} />, <Server size={18} />, <Book size={18} />, <LockIcon size={18} />];

  return (
    <section className="lp-section lp-integrations-section">
      <div className="lp-container">
        <SectionHeader eyebrow={t("integrations.eyebrow")} title={t("integrations.title")} description={t("integrations.description")} align="center" />
        <div className="lp-integrations-layout">
          <div className="lp-integrations-panel">
            <span>{t("integrations.panel.badge")}</span>
            <strong>{t("integrations.panel.title")}</strong>
            <p>{t("integrations.panel.body")}</p>
            <div className="lp-integrations-actions">
              <LandingButton href="https://owlcoder.github.io/tapiz-docs/" variant="secondary">{t("integrations.apiDocsCta")}</LandingButton>
            </div>
          </div>
          <div className="lp-integrations-list">
            {integrations.map((item, index) => (
              <article key={item.title}>
                <span>{icons[index]}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
