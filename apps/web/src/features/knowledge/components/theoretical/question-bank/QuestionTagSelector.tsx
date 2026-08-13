import { useTranslation } from "react-i18next";
import type { QuestionTagDto } from "../../../models/QuestionBank";
import styles from "./QuestionTagSelector.module.css";

interface Props {
  questionTags: QuestionTagDto[];
}

export function QuestionTagSelector({ questionTags }: Props) {
  const { t } = useTranslation("knowledge");

  return (
    <div className={styles.wrap}>
      {questionTags.length === 0 && <span className={styles.empty}>{t("banks.tags.empty")}</span>}
      {questionTags.map((tag) => (
        <span
          key={tag.id}
          className={styles.badge}
          style={{ borderColor: tag.color, color: tag.color, background: `${tag.color}22` }}
        >
          {tag.name}
        </span>
      ))}
    </div>
  );
}
