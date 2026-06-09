import { useState } from "react";
import { BarChart, Database, FileText, QrCode } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionHeader } from "../primitives/SectionHeader";

export function AutomationRulesSection() {
  const { t } = useNamespace("landing");
  const rules = t("automation.rules", { returnObjects: true }) as Array<{ id: string; title: string; body: string }>;
  const icons = [<QrCode size={18} />, <BarChart size={18} />, <FileText size={18} />, <Database size={18} />];
  const [enabled, setEnabled] = useState(["qr", "risk", "audit"]);

  const toggleRule = (id: string) => {
    setEnabled((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  return (
    <section className="lp-section lp-automation-section">
      <div className="lp-container">
        <SectionHeader eyebrow={t("automation.eyebrow")} title={t("automation.title")} description={t("automation.description")} align="center" />
        <div className="lp-automation-grid">
          <article className="lp-automation-meter">
            <small>{t("automation.activeLabel")}</small>
            <strong>{enabled.length}/{rules.length}</strong>
            <p>{enabled.length >= 3 ? t("automation.statusReady") : t("automation.statusPartial")}</p>
            <div className="lp-automation-stack">
              {rules.map((rule) => <span key={rule.id} className={enabled.includes(rule.id) ? "is-on" : ""} />)}
            </div>
          </article>
          <div className="lp-rule-list">
            {rules.map((rule, index) => (
              <button key={rule.id} type="button" className={enabled.includes(rule.id) ? "is-on" : ""} onClick={() => toggleRule(rule.id)}>
                <span>{icons[index]}</span>
                <div><strong>{rule.title}</strong><p>{rule.body}</p></div>
                <i>{enabled.includes(rule.id) ? t("automation.on") : t("automation.off")}</i>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
