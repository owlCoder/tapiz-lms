import { GitCompare } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { SectionTitle } from "../../../landing";
import { IntegrationTable } from "../primitives/IntegrationTable";

type CostRow = { item: string; statusQuo: string; moodle: string; tapiz: string; highlight?: boolean };
type Question = { title: string; body: string };

export function CostsSection() {
  const { t } = useNamespace("integration");
  const rows = t("costs.table.rows", { returnObjects: true }) as CostRow[];
  const questions = t("costs.questions", { returnObjects: true }) as Question[];

  return (
    <article className="lp-integration-panel">
      <SectionTitle icon={<GitCompare size={13} />} eyebrow={t("costs.pill")} title={t("costs.title")} text={t("costs.description")} />

      <h2>{t("costs.tableTitle")}</h2>
      <IntegrationTable
        headers={[
          t("costs.table.headers.item"),
          <>{t("costs.table.headers.statusQuo")}<span className="lp-integration-table-sub">{t("costs.table.headers.statusQuoSub")}</span></>,
          <>{t("costs.table.headers.moodle")}<span className="lp-integration-table-sub">{t("costs.table.headers.moodleSub")}</span></>,
          t("costs.table.headers.tapiz"),
        ]}
        rows={rows.map((row) => ({ cells: [row.item, row.statusQuo, row.moodle, row.tapiz], highlight: row.highlight }))}
      />
      <p className="lp-integration-footnote">{t("costs.table.footnote")}</p>

      <h2>{t("costs.questionsTitle")}</h2>
      <div className="lp-integration-grid-3">
        {questions.map((question) => (
          <div key={question.title} className="lp-integration-card is-muted">
            <h3>{question.title}</h3>
            <p>{question.body}</p>
          </div>
        ))}
      </div>
    </article>
  );
}
