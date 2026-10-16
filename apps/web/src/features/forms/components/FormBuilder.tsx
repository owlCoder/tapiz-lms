// Drag-and-drop question builder for creating and editing survey forms.
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import { Form } from "../models/Form";
import { FormQuestion } from "../models/FormQuestion";
import { FormQuestionCard } from "./FormQuestionCard";
import { Check, Edit, Plus, X } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { isoToLocalDatetimeInput, localDatetimeToIso } from "../../../utils/date";
import { useMySubjects } from "../../subjects";

interface Props {
  /** Controls the SidePanel open/close (drives the slide animation). */
  isOpen: boolean;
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

export function FormBuilder({ isOpen, initialForm, onSave, onCancel }: Props) {
  const { t } = useTranslation("forms");
  const { data: subjects = [] } = useMySubjects();
  const [title, setTitle] = useState(initialForm?.title ?? "");
  const [description, setDescription] = useState(initialForm?.description ?? "");
  const [subjectId, setSubjectId] = useState<number | null>(initialForm?.subjectId ?? null);
  const [publicToken] = useState(initialForm?.publicToken ?? "");
  const [openAt, setOpenAt] = useState(isoToLocalDatetimeInput(initialForm?.openAt));
  const [closeAt, setCloseAt] = useState(isoToLocalDatetimeInput(initialForm?.closeAt));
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
    <SidePanel
      isOpen={isOpen}
      onClose={onCancel}
      title={initialForm ? t("builder.editTitle") : t("builder.newTitle")}
      subtitle={t("builder.subtitle")}
      width="lg"
      icon={initialForm ? <Edit size={18} className="text-txt-3" /> : <Plus size={18} className="text-txt-3" />}
      closeLabel={t("builder.cancel")}
      footer={
        <div className="flex gap-2">
          <Button variant="primary" fullWidth icon={<Check size={16} />} onClick={handleSave} loading={saving}>
            {saving ? t("builder.saving") : t("builder.save")}
          </Button>
          <Button variant="secondary" fullWidth icon={<X size={16} />} onClick={onCancel} disabled={saving}>
            {t("builder.cancel")}
          </Button>
        </div>
      }
    >
    <div className="space-y-5">
      <FormError message={error ?? ""} />

      {/* Form meta */}
      <div className="card space-y-4">
        <div>
          <label className="label">{t("builder.titleLabel")}</label>
          <input className="input-field" placeholder={t("builder.titlePlaceholder")}
            value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <label className="label">{t("builder.descLabel")} <span className="text-txt-3 font-normal">({t("builder.optional")})</span></label>
          <textarea className="input-field resize-none" rows={2} placeholder={t("builder.descPlaceholder")}
            value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div>
          <label className="label">{t("builder.subjectLabel")} <span className="text-txt-3 font-normal">({t("builder.optional")})</span></label>
          <Select
            className="input-field"
            value={subjectId ?? ""}
            disabled={!!initialForm}
            onChange={(e) => setSubjectId(Number(e.target.value) || null)}
          >
            <option value="">{t("builder.subjectNone")}</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.academicYear} {s.name}</option>
            ))}
          </Select>
          <p className="text-2xs text-txt-3 mt-1">
            {initialForm ? t("builder.subjectLockedHint") : t("builder.subjectHint")}
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
          <div>
            <label className="label">{t("builder.openAtLabel")} <span className="text-txt-3 font-normal">({t("builder.optional")})</span></label>
            <input
              type="datetime-local"
              className="input-field text-sm"
              value={openAt}
              onChange={(e) => setOpenAt(e.target.value)}
            />
            <p className="text-2xs text-txt-3 mt-1">{t("builder.openAtHint")}</p>
          </div>
          <div>
            <label className="label">{t("builder.closeAtLabel")} <span className="text-txt-3 font-normal">({t("builder.optional")})</span></label>
            <input
              type="datetime-local"
              className="input-field text-sm"
              value={closeAt}
              onChange={(e) => setCloseAt(e.target.value)}
            />
            <p className="text-2xs text-txt-3 mt-1">{t("builder.closeAtHint")}</p>
          </div>
        </div>
      </div>

      {/* Questions */}
      <div className="space-y-3">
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

        <button onClick={addQuestion}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border py-3 text-sm text-txt-3 transition-colors hover:border-(--tapiz-selected-border) hover:bg-(--tapiz-selected-soft) hover:text-txt-1">
          <Plus size={16} />{t("builder.addQuestion")}
        </button>
      </div>
    </div>
    </SidePanel>
  );
}

