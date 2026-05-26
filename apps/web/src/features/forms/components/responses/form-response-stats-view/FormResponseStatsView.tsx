import { FormResponseStatsEmptyState } from "./FormResponseStatsEmptyState";
import { FormResponseStatsSkeleton } from "./FormResponseStatsSkeleton";
import { QuestionStatCard } from "./QuestionStatCard";
import styles from "./FormResponseStatsView.module.css";
import type { FormResponseStatsViewProps } from "./types";
import { useFormResponseStats } from "./useFormResponseStats";

export function FormResponseStatsView({ formId }: FormResponseStatsViewProps) {
  const { stats, loading } = useFormResponseStats(formId);

  if (loading) return <FormResponseStatsSkeleton />;
  if (!stats || stats.questions.length === 0) return <FormResponseStatsEmptyState />;

  return (
    <div className={styles.grid}>
      {stats.questions.map((question) => <QuestionStatCard key={question.id} stat={question} />)}
    </div>
  );
}
