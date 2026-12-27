// Question builder for creating and editing survey forms.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, Check, EmptyState, FormError, FormIcon, HelpCircle, Plus, X } from "@tapizlabs/ui";
import { isoToLocalDatetimeInput, localDatetimeToIso } from "../../../utils/date";
import type { Form } from "../models/Form";
import type { FormQuestion } from "../models/FormQuestion";
import { FormBasicsFields, type FormBasics } from "./FormBasicsFields";
import { FormQuestionCard } from "./FormQuestionCard";

interface Props {
  initialForm?: Form;
  onSave: (data: {
    title: string;
    description?: string;
    publicToken?: string;
    subjectId?: number | null;
    openAt?: string | null;
    closeAt?: string | null;
    questions: FormQuestion[];
  }) => Promise<void>;
  onCancel: () => void;
}

export function FormBuilder({ initialForm, onSave, onCancel }: Props) {
  const { t } = useTranslation("forms");
  const [basics, setBasics] = useState<FormBasics>(() => ({
    title: initialForm?.title ?? "",
    description: initialForm?.description ?? "",
    subjectId: initialForm?.subjectId ?? null,
    openAt: isoToLocalDatetimeInput(initialForm?.openAt),
    closeAt: isoToLocalDatetimeInput(initialForm?.closeAt),
  }));
  const [publicToken] = useState(initialForm?.publicToken ?? "");
  const [questions, setQuestions] = useState<FormQuestion[]>(
    initialForm?.questions?.map((q) => ({ ...q, options: q.options ?? [] })) ?? [],
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const addQuestion = () =>
    setQuestions((q) => [...q, { label: "", type: "text", required: false, options: [] }]);

  const updateQ = (idx: number, patch: Partial<FormQuestion>) =>
    setQuestions((q) => q.map((x, i) => (i === idx ? { ...x, ...patch } : x)));

  /** Drops any `condition` that no longer references a question earlier in the list (removed or reordered past it). */
  const clearInvalidConditions = (list: FormQuestion[]): FormQuestion[] =>
    list.map((q, idx) => {
      if (!q.condition) return q;
      const validTargetIds = new Set(list.slice(0, idx).map((p) => p.id).filter((id) => id != null));
      return validTargetIds.has(q.condition.questionId) ? q : { ...q, condition: null };
    });

  const removeQ = (idx: number) =>
    setQuestions((q) => clearInvalidConditions(q.filter((_, i) => i !== idx)));

  const moveQ = (idx: number, dir: -1 | 1) => {
    const next = [...questions];
    const swap = idx + dir;
    if (swap < 0 || swap >= next.length) return;
    [next[idx], next[swap]] = [next[swap], next[idx]];
    setQuestions(clearInvalidConditions(next));
  };

  const addOption = (idx: number) => updateQ(idx, { options: [...(questions[idx].options ?? []), ""] });
  const updateOption = (qIdx: number, oIdx: number, val: string) => {
    const opts = [...(questions[qIdx].options ?? [])]; opts[oIdx] = val;
    updateQ(qIdx, { options: opts });
  };
  const removeOption = (qIdx: number, oIdx: number) => {
    const opts = [...(questions[qIdx].options ?? [])]; opts.splice(oIdx, 1);
    updateQ(qIdx, { options: opts });
  };

  const handleSave = async () => {
    const { title, description, subjectId, openAt, closeAt } = basics;
    if (!title.trim()) { setError(t("builder.errorTitle")); return; }
    if (questions.some((q) => !q.label.trim())) { setError(t("builder.errorQuestion")); return; }
    const invalid = questions.find(
      (q) => ["select", "radio", "checkbox"].includes(q.type) && (!q.options || q.options.length === 0),
    );
    if (invalid) { setError(t("builder.errorOptions")); return; }
    setError(""); setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        description: description.trim() || undefined,
        publicToken: publicToken.trim() || undefined,
        subjectId,
        openAt: localDatetimeToIso(openAt),
        closeAt: localDatetimeToIso(closeAt),
        questions: questions.map((q, idx) => ({ ...q, position: idx })),
      });
    } catch {
      setError(t("builder.errorToken"));
    } finally { setSaving(false); }
  };

  return (
    <BaseModal
      isOpen
      onClose={onCancel}
      // A stray press beside the dialog must not throw away the questions.
      closeOnBackdrop={false}
      size="2xl"
      title={initialForm ? t("builder.editTitle") : t("builder.newTitle")}
      icon={<FormIcon size={20} />}
      footer={
        <>
          <Button type="button" variant="secondary" icon={<X size={14} />} onClick={onCancel} disabled={saving}>
            {t("builder.cancel")}
          </Button>
          <Button type="button" variant="primary" icon={<Check size={14} />} onClick={() => void handleSave()} loading={saving}>
            {saving ? t("builder.saving") : t("builder.save")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <FormError message={error} />
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
          <FormBasicsFields value={basics} onChange={(patch) => setBasics((current) => ({ ...current, ...patch }))} subjectLocked={!!initialForm} />
          <div className="flex min-w-0 flex-col gap-3">
            {questions.length === 0 && (
              <EmptyState size="compact" surface={false} icon={<HelpCircle size={20} />} title={t("builder.noQuestionsTitle")} description={t("builder.noQuestionsBody")} />
            )}
            {questions.map((q, idx) => (
              <FormQuestionCard
                key={q.id ?? `new-${idx}`}
                question={q}
                index={idx}
                total={questions.length}
                priorQuestions={questions.slice(0, idx)}
                onUpdate={(patch) => updateQ(idx, patch)}
                onRemove={() => removeQ(idx)}
                onMove={(dir) => moveQ(idx, dir)}
                onAddOption={() => addOption(idx)}
                onUpdateOption={(oIdx, val) => updateOption(idx, oIdx, val)}
                onRemoveOption={(oIdx) => removeOption(idx, oIdx)}
              />
            ))}
            <Button type="button" variant="secondary" fullWidth icon={<Plus size={14} />} onClick={addQuestion}>
              {t("builder.addQuestion")}
            </Button>
          </div>
        </div>
      </div>
    </BaseModal>
  );
}
