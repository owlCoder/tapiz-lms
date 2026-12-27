import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Check, Textarea, X } from "@tapizlabs/ui";

interface FlashcardInlineFormProps {
  initialQuestion?: string;
  initialAnswer?: string;
  onSubmit: (values: { question: string; answer: string }) => void;
  onCancel: () => void;
  isSubmitting: boolean;
}

export function FlashcardInlineForm({
  initialQuestion = "",
  initialAnswer = "",
  onSubmit,
  onCancel,
  isSubmitting,
}: FlashcardInlineFormProps) {
  const { t } = useTranslation("flashcards");
  const [question, setQuestion] = useState(initialQuestion);
  const [answer, setAnswer] = useState(initialAnswer);

  const canSubmit = question.trim().length > 0 && answer.trim().length > 0;

  return (
    <div className="space-y-3 rounded-xl border border-(--tapiz-card-border) p-4">
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-txt-2">{t("detail.questionLabel")}</label>
        <Textarea value={question} onChange={(e) => setQuestion(e.target.value)} rows={2} maxLength={2000} />
      </div>
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-txt-2">{t("detail.answerLabel")}</label>
        <Textarea value={answer} onChange={(e) => setAnswer(e.target.value)} rows={2} maxLength={2000} />
      </div>
      <div className="flex gap-2">
        <Button
          variant="primary"
          size="sm"
          className="w-1/2"
          icon={<Check size={13} />}
          disabled={!canSubmit}
          loading={isSubmitting}
          onClick={() => onSubmit({ question: question.trim(), answer: answer.trim() })}
        >
          {t("detail.save")}
        </Button>
        <Button variant="secondary" size="sm" className="w-1/2" icon={<X size={13} />} onClick={onCancel}>{t("detail.cancel")}</Button>
      </div>
    </div>
  );
}
