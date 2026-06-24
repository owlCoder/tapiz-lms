import { useState } from "react";
import { useTranslation } from "react-i18next";
import styles from "./FormResponseStatsView.module.css";
import type { TextAnswersProps } from "./types";

export function TextAnswers({ answers }: TextAnswersProps) {
  const { t } = useTranslation("forms");
  const [expanded, setExpanded] = useState(false);
  const shownAnswers = expanded ? answers : answers.slice(0, 5);

  return (
    <div className={styles.textAnswers}>
      {shownAnswers.map((answer, index) => (
        <div key={`${answer}-${index}`} className={styles.textAnswer}>{answer}</div>
      ))}
      {answers.length > 5 && (
        <button className={styles.showMore} onClick={() => setExpanded((isExpanded) => !isExpanded)}>
          {expanded ? t("statsView.showLess") : t("statsView.showMore", { count: answers.length - 5 })}
        </button>
      )}
    </div>
  );
}
