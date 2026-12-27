import { Button, ChevronDown, ChevronUp, Input, Plus, Select, Switch, Trash, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { FormQuestion } from "../models/FormQuestion";
import type { QuestionConditionOperator, QuestionType } from "../models/question";

function needsOptions(type: QuestionType) {
  return ["select", "radio", "checkbox"].includes(type);
}

interface Props {
  question: FormQuestion;
  index: number;
  total: number;
  /** Every question earlier in the form that this one could show a "depends on" picker for (must already have a saved `id`). */
  priorQuestions: FormQuestion[];
  onUpdate: (patch: Partial<FormQuestion>) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
  onAddOption: () => void;
  onUpdateOption: (oIdx: number, val: string) => void;
  onRemoveOption: (oIdx: number) => void;
}

export function FormQuestionCard({ question, index, total, priorQuestions, onUpdate, onRemove, onMove, onAddOption, onUpdateOption, onRemoveOption }: Props) {
  const { t } = useNamespace("forms");
  const conditionCandidates = priorQuestions.filter((q) => q.id != null);
  const triggerQuestion = conditionCandidates.find((q) => q.id === question.condition?.questionId);
  const name = t("question.placeholder", { index: index + 1 });

  const types: { value: QuestionType; label: string }[] = [
    { value: "text", label: t("questionTypes.short") },
    { value: "textarea", label: t("questionTypes.long") },
    { value: "number", label: t("questionTypes.number") },
    { value: "select", label: t("questionTypes.dropdown") },
  ];

  const patchCondition = (patch: Partial<NonNullable<FormQuestion["condition"]>>) =>
    onUpdate({ condition: { ...question.condition!, ...patch } });

  return (
    <section className="flex flex-col gap-3 rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) p-3">
      <header className="flex items-center gap-1">
        <h3 className="min-w-0 flex-1 text-sm font-semibold text-txt-1">{name}</h3>
        <Button type="button" variant="ghost" size="sm" icon={<ChevronUp size={15} />} disabled={index === 0} onClick={() => onMove(-1)} title={t("question.moveUp")} aria-label={t("question.moveUp")} />
        <Button type="button" variant="ghost" size="sm" icon={<ChevronDown size={15} />} disabled={index === total - 1} onClick={() => onMove(1)} title={t("question.moveDown")} aria-label={t("question.moveDown")} />
        <Button type="button" variant="ghost" size="sm" icon={<Trash size={15} />} onClick={onRemove} title={t("question.remove")} aria-label={t("question.remove")} />
      </header>

      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <Input aria-label={name} placeholder={t("question.textPlaceholder")} value={question.label} onChange={(e) => onUpdate({ label: e.target.value })} />
        <Select aria-label={t("question.type")} value={question.type} onChange={(e) => onUpdate({ type: e.target.value as QuestionType, options: [] })}>
          {types.map((type) => (
            <option key={type.value} value={type.value}>{type.label}</option>
          ))}
        </Select>
      </div>

      {needsOptions(question.type) && (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-semibold text-txt-3">{t("question.options")}</p>
          {(question.options ?? []).map((option, oIdx) => (
            <div key={oIdx} className="flex items-center gap-1.5">
              <div className="min-w-0 flex-1">
                <Input
                  aria-label={t("question.optionPlaceholder", { index: oIdx + 1 })}
                  placeholder={t("question.optionPlaceholder", { index: oIdx + 1 })}
                  value={option}
                  onChange={(e) => onUpdateOption(oIdx, e.target.value)}
                />
              </div>
              <Button type="button" variant="ghost" size="sm" icon={<X size={15} />} onClick={() => onRemoveOption(oIdx)} title={t("question.removeOption")} aria-label={t("question.removeOption")} />
            </div>
          ))}
          <Button type="button" variant="ghost" size="sm" className="self-start" icon={<Plus size={14} />} onClick={onAddOption}>
            {t("question.addOption")}
          </Button>
        </div>
      )}

      <Switch label={t("question.required")} checked={question.required} onChange={() => onUpdate({ required: !question.required })} />

      {conditionCandidates.length > 0 && (
        <>
          <Switch
            label={t("question.conditional")}
            checked={question.condition != null}
            onChange={() => onUpdate({ condition: question.condition ? null : { questionId: conditionCandidates[0].id!, operator: "equals", value: [""] } })}
          />
          {question.condition && (
            <div className="grid gap-2 sm:grid-cols-3">
              <Select aria-label={t("question.conditionShowIf")} value={question.condition.questionId} onChange={(e) => patchCondition({ questionId: Number(e.target.value) })}>
                {conditionCandidates.map((q) => (
                  <option key={q.id} value={q.id}>{q.label || t("question.untitled")}</option>
                ))}
              </Select>
              <Select aria-label={t("question.conditionOperator")} value={question.condition.operator} onChange={(e) => patchCondition({ operator: e.target.value as QuestionConditionOperator })}>
                <option value="equals">{t("question.conditionEquals")}</option>
                <option value="notEquals">{t("question.conditionNotEquals")}</option>
              </Select>
              {needsOptions(triggerQuestion?.type ?? "text") && (triggerQuestion?.options?.length ?? 0) > 0 ? (
                <Select aria-label={t("question.conditionValuePlaceholder")} value={question.condition.value[0] ?? ""} onChange={(e) => patchCondition({ value: [e.target.value] })}>
                  {triggerQuestion!.options!.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </Select>
              ) : (
                <Input aria-label={t("question.conditionValuePlaceholder")} placeholder={t("question.conditionValuePlaceholder")} value={question.condition.value[0] ?? ""} onChange={(e) => patchCondition({ value: [e.target.value] })} />
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
