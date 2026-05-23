import { useEffect, useRef, useState } from "react";
import { Chart, ArcElement, Tooltip, Legend, PieController } from "chart.js";
import { formService } from "../../services/formService";
import { FormQuestionStat, FormResponseStatsDto } from "../../models/FormResponseStats";
import styles from "./FormResponseStatsView.module.css";

Chart.register(PieController, ArcElement, Tooltip, Legend);

const PIE_COLORS = [
  "#6366f1","#f59e0b","#10b981","#ef4444","#3b82f6",
  "#8b5cf6","#ec4899","#14b8a6","#f97316","#84cc16",
];

function PieChart({ options }: { options: { text: string; count: number; percentage: number }[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const chart = new Chart(ref.current, {
      type: "pie",
      data: {
        labels: options.map(o => `${o.text} (${o.percentage}%)`),
        datasets: [{ data: options.map(o => o.count), backgroundColor: PIE_COLORS }],
      },
      options: {
        plugins: { legend: { position: "right", labels: { font: { size: 11 }, color: "var(--color-txt-2)" } } },
        responsive: true,
        maintainAspectRatio: true,
      },
    });
    return () => chart.destroy();
  }, [options]);
  return <canvas ref={ref} className={styles.pieCanvas} />;
}

function WordCloud({ answers }: { answers: string[] }) {
  const freq = new Map<string, number>();
  for (const ans of answers) {
    for (const word of ans.toLowerCase().split(/\s+/).filter(w => w.length > 2)) {
      freq.set(word, (freq.get(word) ?? 0) + 1);
    }
  }
  const sorted = Array.from(freq.entries()).sort((a, b) => b[1] - a[1]).slice(0, 40);
  const max = sorted[0]?.[1] ?? 1;
  return (
    <div className={styles.wordCloud}>
      {sorted.map(([word, count]) => (
        <span
          key={word}
          className={styles.word}
          style={{ fontSize: `${0.7 + (count / max) * 1.3}rem`, opacity: 0.5 + (count / max) * 0.5 }}
        >
          {word}
        </span>
      ))}
    </div>
  );
}

function QuestionStatCard({ stat }: { stat: FormQuestionStat }) {
  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <span className={styles.cardTitle}>{stat.text}</span>
        <span className={styles.cardCount}>{stat.totalResponses} odgovora</span>
      </div>
      {stat.totalResponses === 0 && (
        <p className={styles.noData}>Nema odgovora</p>
      )}
      {stat.options && stat.options.length > 0 && stat.totalResponses > 0 && (
        <div className={styles.pieWrap}>
          <PieChart options={stat.options} />
        </div>
      )}
      {stat.answers && stat.answers.length > 0 && (
        <WordCloud answers={stat.answers} />
      )}
    </div>
  );
}

interface Props { formId: number; }

export function FormResponseStatsView({ formId }: Props) {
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
    return <p className={styles.empty}>Nema statističkih podataka za ovu formu.</p>;
  }

  return (
    <div className={styles.grid}>
      {stats.questions.map(q => <QuestionStatCard key={q.id} stat={q} />)}
    </div>
  );
}
