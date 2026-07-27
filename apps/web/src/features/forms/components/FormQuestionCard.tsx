import { useNamespace } from '../../../i18n/useNamespace';
import * as Icon from "@tapizlabs/ui";
import { Checkbox, Select } from "@tapizlabs/ui";
import { FormQuestion } from "../models/FormQuestion";
import { QuestionConditionOperator, QuestionType } from "../../../types/question";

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
  const { t } = useNamespace('forms');
  const conditionCandidates = priorQuestions.filter((q) => q.id != null);
  const triggerQuestion = conditionCandidates.find((q) => q.id === question.condition?.questionId);

  const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
    { value: "text",     label: t("questionTypes.short")    },
    { value: "textarea", label: t("questionTypes.long")     },
    { value: "number",   label: t("questionTypes.number")   },
    { value: "select",   label: t("questionTypes.dropdown") },
  ];

  return (
    <div className="card" style={{ animation: "var(--animate-fade-in-up)" }}>
      <div className="flex items-start gap-3">
        <div className="flex flex-col items-center gap-1 pt-1 shrink-0">
          <button onClick={() => onMove(-1)} disabled={index === 0}
            className="text-txt-3 hover:text-txt-2 disabled:opacity-20 transition-colors" title={t("question.moveUp")}>
            <Icon.ChevronUp size={14} />
          </button>
          <span className="text-xs text-txt-3">{index + 1}</span>
          <button onClick={() => onMove(1)} disabled={index === total - 1}
            className="text-txt-3 hover:text-txt-2 disabled:opacity-20 transition-colors" title={t("question.moveDown")}>
            <Icon.ChevronDown size={14} />
          </button>
        </div>

        <div className="flex-1 space-y-3 min-w-0">
          <div className="flex gap-2 flex-wrap">
            <input
              className="input-field flex-1 min-w-0"
              placeholder={t("question.placeholder", { index: index + 1 })}
              value={question.label}
              onChange={(e) => onUpdate({ label: e.target.value })}
            />
            <Select className="input-field w-44 shrink-0" value={question.type}
              onChange={(e) => onUpdate({ type: e.target.value as QuestionType, options: [] })}>
              {QUESTION_TYPES.map((qt) => (
                <option key={qt.value} value={qt.value}>{qt.label}</option>
              ))}
            </Select>
          </div>

          {needsOptions(question.type) && (
            <div className="pl-1 space-y-2">
              <p className="text-xs font-medium text-txt-2">{t("question.options")}</p>
              {(question.options ?? []).map((opt, oIdx) => (
                <div key={oIdx} className="flex gap-2">
                  <input className="input-field flex-1 text-sm py-1.5"
                    placeholder={t("question.optionPlaceholder", { index: oIdx + 1 })}
                    value={opt} onChange={(e) => onUpdateOption(oIdx, e.target.value)} />
                  <button onClick={() => onRemoveOption(oIdx)} className="text-txt-3 hover:text-warn transition-colors">
                    <Icon.X size={14} />
                  </button>
                </div>
              ))}
              <button onClick={onAddOption} className="flex items-center gap-1.5 text-xs text-primary-300 hover:text-primary-400 transition-colors">
                <Icon.Plus size={12} /> {t("question.addOption")}
              </button>
            </div>
          )}

          <Checkbox label={t("question.required")} checked={question.required}
            onChange={(e) => onUpdate({ required: e.target.checked })} size="sm" />

          {conditionCandidates.length > 0 && (
            <div className="pl-1 space-y-2">
              <Checkbox
                label={t("question.conditional")}
                checked={question.condition != null}
                onChange={(e) =>
                  onUpdate({
                    condition: e.target.checked
                      ? { questionId: conditionCandidates[0].id!, operator: "equals", value: [""] }
                      : null,
                  })
                }
                size="sm"
              />
              {question.condition && (
                <div className="flex gap-2 flex-wrap items-center">
                  <span className="text-xs text-txt-3">{t("question.conditionShowIf")}</span>
                  <Select
                    className="input-field w-44 text-sm py-1.5"
                    value={question.condition.questionId}
                    onChange={(e) =>
                      onUpdate({ condition: { ...question.condition!, questionId: Number(e.target.value) } })
                    }
                  >
                    {conditionCandidates.map((q) => (
                      <option key={q.id} value={q.id}>{q.label || t("question.untitled")}</option>
                    ))}
                  </Select>
                  <Select
                    className="input-field w-36 text-sm py-1.5"
                    value={question.condition.operator}
                    onChange={(e) =>
                      onUpdate({
                        condition: { ...question.condition!, operator: e.target.value as QuestionConditionOperator },
                      })
                    }
                  >
                    <option value="equals">{t("question.conditionEquals")}</option>
                    <option value="notEquals">{t("question.conditionNotEquals")}</option>
                  </Select>
                  {needsOptions(triggerQuestion?.type ?? "text") && (triggerQuestion?.options?.length ?? 0) > 0 ? (
                    <Select
                      className="input-field flex-1 min-w-32 text-sm py-1.5"
                      value={question.condition.value[0] ?? ""}
                      onChange={(e) =>
                        onUpdate({ condition: { ...question.condition!, value: [e.target.value] } })
                      }
                    >
                      {triggerQuestion!.options!.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </Select>
                  ) : (
                    <input
                      className="input-field flex-1 min-w-32 text-sm py-1.5"
                      placeholder={t("question.conditionValuePlaceholder")}
                      value={question.condition.value[0] ?? ""}
                      onChange={(e) =>
                        onUpdate({ condition: { ...question.condition!, value: [e.target.value] } })
                      }
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <button onClick={onRemove} className="text-txt-3 hover:text-warn transition-colors shrink-0 mt-1" title={t("question.remove")}>
          <Icon.Trash size={15} />
        </button>
      </div>
    </div>
  );
}

