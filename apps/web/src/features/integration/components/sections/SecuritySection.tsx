import { Shield } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionTitle } from "../../../landing";

type QaItem = { question: string; answer: string };
type QaGroup = { title: string; items: QaItem[] };

export function SecuritySection() {
  const { t } = useNamespace("integration");
  const groups = t("security.groups", { returnObjects: true }) as QaGroup[];

  return (
    <article className="lp-integration-panel">
      <SectionTitle icon={<Shield size={13} />} eyebrow={t("security.pill")} title={t("security.title")} text={t("security.description")} />

      {groups.map((group) => (
        <div key={group.title}>
          <h2>{group.title}</h2>
          <div className="lp-integration-qa-list">
            {group.items.map((item) => (
              <div key={item.question} className="lp-integration-qa">
                <div className="lp-integration-qa-question">{item.question}</div>
                <div className="lp-integration-qa-answer">{item.answer}</div>
              </div>
            ))}
          </div>
        </div>
      ))}

      <h2>{t("security.itTitle")}</h2>
      <div className="lp-integration-card is-primary">
        <p>{t("security.itBody")}</p>
      </div>
    </article>
  );
}
