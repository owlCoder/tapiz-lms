import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { bankService } from "../../services/knowledgeService";
import { qk } from "../../../../shared/queryKeys";
import type { QuestionTagDto } from "../../models/QuestionBank";
import styles from "./QuestionTagSelector.module.css";

interface Props {
  questionId: number;
  bankId: number;
  bankTags: QuestionTagDto[];
  questionTags: QuestionTagDto[];
}

export function QuestionTagSelector({ questionId, bankId, bankTags, questionTags }: Props) {
  const { t } = useTranslation("knowledge");
  const qc = useQueryClient();

  const selectedIds = new Set(questionTags.map((tag) => tag.id));

  const mutation = useMutation({
    mutationFn: (tagIds: number[]) => bankService.setQuestionTags(questionId, tagIds),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.questionBank(bankId) });
      qc.invalidateQueries({ queryKey: qk.bankQuestions(bankId) });
    },
  });

  const toggle = (tagId: number) => {
    const next = selectedIds.has(tagId)
      ? Array.from(selectedIds).filter(id => id !== tagId)
      : [...Array.from(selectedIds), tagId];
    mutation.mutate(next);
  };

  return (
    <div className={styles.wrap}>
      {bankTags.length === 0 && <span className={styles.empty}>{t("banks.tags.empty")}</span>}
      {bankTags.map((tag) => {
        const active = selectedIds.has(tag.id);
        return (
          <button
            key={tag.id}
            type="button"
            className={styles.badge}
            style={{
              borderColor: tag.color,
              color: tag.color,
              background: active ? `${tag.color}22` : "transparent",
            }}
            onClick={() => toggle(tag.id)}
            title={active ? t("banks.tags.removeFromQuestion") : t("banks.tags.addToQuestion")}
          >
            {tag.name}
          </button>
        );
      })}
    </div>
  );
}
