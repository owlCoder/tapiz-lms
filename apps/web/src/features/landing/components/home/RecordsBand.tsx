import { CheckCircle, Clock, Download, History, Lock, PenLine } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

const RECORDS = [
  ["history", Clock],
  ["kept", CheckCircle],
  ["access", Lock],
  ["export", Download],
] as const;

type LogRow = { when: string; who: string; what: string };

export function RecordsBand() {
  const { t } = useNamespace("landing");
  const rows = t("home.records.log.rows", { returnObjects: true }) as LogRow[];

  return (
    <section className="site-wrap site-section" aria-labelledby="records-title">
      <div className="home-records">
        <div>
          <h2 id="records-title">{t("home.records.title")}</h2>
          <p className="home-records__lead">{t("home.records.lead")}</p>
          <div className="home-records__grid">
            {RECORDS.map(([key, Icon]) => (
              <article key={key}>
                <Icon size={20} aria-hidden="true" />
                <h3>{t(`home.records.${key}.title`)}</h3>
                <p>{t(`home.records.${key}.text`)}</p>
              </article>
            ))}
          </div>
        </div>
        <figure className="home-log">
          <figcaption>
            <History size={16} aria-hidden="true" />
            {t("home.records.log.title")}
          </figcaption>
          <ol>
            {rows.map((row) => (
              <li key={row.when}>
                <span aria-hidden="true"><PenLine size={14} /></span>
                <strong>{row.what}</strong>
                <small>{row.who} · {row.when}</small>
              </li>
            ))}
          </ol>
        </figure>
      </div>
    </section>
  );
}
