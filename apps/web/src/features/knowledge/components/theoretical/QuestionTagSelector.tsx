import { useState } from "react";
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
  const [open, setOpen] = useState(false);

  const selectedIds = new Set(questionTags.map(t => t.id));

  const mutation = useMutation({
    mutationFn: (tagIds: number[]) => bankService.setQuestionTags(questionId, tagIds),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.questionBank(bankId) }),
  });

  const toggle = (tagId: number) => {
    const next = selectedIds.has(tagId)
      ? Array.from(selectedIds).filter(id => id !== tagId)
      : [...Array.from(selectedIds), tagId];
    mutation.mutate(next);
  };

  return (
    <div className={styles.wrap}>
      {questionTags.map(t => (
        <span key={t.id} className={styles.badge} style={{ borderColor: t.color, color: t.color }}>{t.name}</span>
      ))}
      <div className={styles.relative}>
        <button className={styles.addBtn} onClick={() => setOpen(v => !v)} title={t("banks.tags.addTagTitle")}>+</button>
        {open && (
          <div className={styles.dropdown}>
            {bankTags.length === 0 && <span className={styles.empty}>{t("banks.tags.empty")}</span>}
            {bankTags.map(t => (
              <label key={t.id} className={styles.option}>
                <input
                  type="checkbox"
                  checked={selectedIds.has(t.id)}
                  onChange={() => toggle(t.id)}
                />
                <span className={styles.dot} style={{ background: t.color }} />
                <span>{t.name}</span>
              </label>
            ))}
            <button className={styles.close} onClick={() => setOpen(false)}>{t("attempt.close")}</button>
          </div>
        )}
      </div>
    </div>
  );
}
