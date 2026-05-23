import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { formService } from "../../services/formService";
import { FormQuestionStat, FormResponseStatsDto } from "../../models/FormResponseStats";
import styles from "./FormResponseStatsView.module.css";

const PALETTE = [
  "#1eb5d4","#d4ff3a","#ff7a4d","#4dd6a3","#5ee7ff",
  "#b8e620","#0e7088","#e4ff66","#38d4f0","#1496b3",
];

function BarOption({ text, count, percentage, color }: { text: string; count: number; percentage: number; color: string }) {
  return (
    <div className={styles.barRow}>
      <div className={styles.barLabel}>{text}</div>
      <div className={styles.barTrack}>
        <div className={styles.barFill} style={{ width: `${percentage}%`, backgroundColor: color }} />
      </div>
      <div className={styles.barMeta}>
        <span className={styles.barCount}>{count}</span>
        <span className={styles.barPct}>{percentage}%</span>
      </div>
    </div>
  );
}

function TextAnswers({ answers }: { answers: string[] }) {
  const { t } = useTranslation("forms");
  const [expanded, setExpanded] = useState(false);
  const shown = expanded ? answers : answers.slice(0, 5);
  return (
    <div className={styles.textAnswers}>
      {shown.map((a, i) => (
        <div key={i} className={styles.textAnswer}>{a}</div>
      ))}
      {answers.length > 5 && (
        <button className={styles.showMore} onClick={() => setExpanded(e => !e)}>
          {expanded ? t("statsView.showLess") : t("statsView.showMore", { count: answers.length - 5 })}
        </button>
      )}
    </div>
  );
}

function QuestionStatCard({ stat }: { stat: FormQuestionStat }) {
  const { t } = useTranslation("forms");
  const hasOptions = stat.options && stat.options.length > 0 && stat.totalResponses > 0;
  const hasAnswers = stat.answers && stat.answers.length > 0;

  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <span className={styles.cardTitle}>{stat.text}</span>
        <span className={styles.cardCount}>{stat.totalResponses} {t("statsView.responses")}</span>
      </div>
      {stat.totalResponses === 0 && (
        <p className={styles.noData}>{t("statsView.noData")}</p>
      )}
      {hasOptions && (
        <div className={styles.barList}>
          {stat.options!.map((o, i) => (
            <BarOption key={i} {...o} color={PALETTE[i % PALETTE.length]} />
          ))}
        </div>
      )}
      {hasAnswers && <TextAnswers answers={stat.answers!} />}
    </div>
  );
}

interface Props { formId: number; }

export function FormResponseStatsView({ formId }: Props) {
  const { t } = useTranslation("forms");
  const [stats, setStats] = useState<FormResponseStatsDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    formService.getResponseStats(formId)
      .then(r => setStats(r.data))
      .finally(() => setLoading(false));
  }, [formId]);

  if (loading) {
    return (
      <div className={styles.skeletonGrid}>
        {[1, 2, 3].map(i => <div key={i} className={styles.skeleton} />)}
      </div>
    );
  }

  if (!stats || stats.questions.length === 0) {
    return <p className={styles.empty}>{t("statsView.empty")}</p>;
  }

  return (
    <div className={styles.grid}>
      {stats.questions.map(q => <QuestionStatCard key={q.id} stat={q} />)}
    </div>
  );
}
