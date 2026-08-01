import { useTranslation } from "react-i18next";
import { EmptyState, BarChart } from "@tapizlabs/ui";
import { CHART_PALETTE } from "./constants";
import { BarOption } from "./BarOption";
import { TextAnswers } from "./TextAnswers";
import styles from "./FormResponseStatsView.module.css";
import type { QuestionStatCardProps } from "./types";

export function QuestionStatCard({ stat }: QuestionStatCardProps) {
  const { t } = useTranslation("forms");
  const hasOptions = stat.options && stat.options.length > 0 && stat.totalResponses > 0;
  const hasAnswers = stat.answers && stat.answers.length > 0;

  return (
    <div className={styles.card}>
      <div className={styles.cardHeader}>
        <span className={styles.cardTitle}>{stat.text}</span>
        <span className={styles.cardCount}>
          {stat.totalResponses} {t("statsView.responses")}
        </span>
      </div>
      {stat.totalResponses === 0 ? (
        <EmptyState
          size="compact"
          surface={false}
          glyph="forms"
          icon={<BarChart size={20} />}
          message={t("statsView.noData")}
        />
      ) : null}
      {hasOptions && (
        <div className={styles.barList}>
          {stat.options?.map((option, index) => (
            <BarOption key={`${option.text}-${index}`} {...option} color={CHART_PALETTE[index % CHART_PALETTE.length]} />
          ))}
        </div>
      )}
      {hasAnswers && <TextAnswers answers={stat.answers ?? []} />}
    </div>
  );
}
