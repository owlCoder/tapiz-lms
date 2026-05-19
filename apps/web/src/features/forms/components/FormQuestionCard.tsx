import { useNamespace } from '../../../i18n/useNamespace';
import * as Icon from "../../../shared/components/icons";
import { Checkbox } from "../../../shared/components/ui/forms/Checkbox";
import { FormQuestion } from "../models/FormQuestion";
import { QuestionType } from "../../../types/question";

function needsOptions(type: QuestionType) {
  return ["select", "radio", "checkbox"].includes(type);
}

interface Props {
  question: FormQuestion;
  index: number;
  total: number;
  onUpdate: (patch: Partial<FormQuestion>) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
  onAddOption: () => void;
  onUpdateOption: (oIdx: number, val: string) => void;
  onRemoveOption: (oIdx: number) => void;
}

export function FormQuestionCard({ question, index, total, onUpdate, onRemove, onMove, onAddOption, onUpdateOption, onRemoveOption }: Props) {
  const { t } = useNamespace('forms');

  const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
    { value: "text",     label: t("forms.questionTypes.short")    },
    { value: "textarea", label: t("forms.questionTypes.long")     },
    { value: "number",   label: t("forms.questionTypes.number")   },
    { value: "select",   label: t("forms.questionTypes.dropdown") },
  ];

  return (
    <div className="card" style={{ animation: "var(--animate-fade-in-up)" }}>
      <div className="flex items-start gap-3">
        <div className="flex flex-col items-center gap-1 pt-1 shrink-0">
          <button onClick={() => onMove(-1)} disabled={index === 0}
            className="text-gray-300 hover:text-gray-500 disabled:opacity-20 transition-colors" title={t("forms.question.moveUp")}>
            <Icon.ChevronUp size={14} />
          </button>
          <span className="text-xs text-gray-300 font-mono">{index + 1}</span>
          <button onClick={() => onMove(1)} disabled={index === total - 1}
            className="text-gray-300 hover:text-gray-500 disabled:opacity-20 transition-colors" title={t("forms.question.moveDown")}>
            <Icon.ChevronDown size={14} />
          </button>
        </div>

        <div className="flex-1 space-y-3 min-w-0">
          <div className="flex gap-2 flex-wrap">
            <input
              className="input-field flex-1 min-w-0"
              placeholder={t("forms.question.placeholder", { index: index + 1 })}
              value={question.label}
              onChange={(e) => onUpdate({ label: e.target.value })}
            />
            <select className="input-field w-44 shrink-0" value={question.type}
              onChange={(e) => onUpdate({ type: e.target.value as QuestionType, options: [] })}>
              {QUESTION_TYPES.map((qt) => (
                <option key={qt.value} value={qt.value}>{qt.label}</option>
              ))}
            </select>
          </div>

          {needsOptions(question.type) && (
            <div className="pl-1 space-y-2">
              <p className="text-xs font-medium text-gray-500">{t("forms.question.options")}</p>
              {(question.options ?? []).map((opt, oIdx) => (
                <div key={oIdx} className="flex gap-2">
                  <input className="input-field flex-1 text-sm py-1.5"
                    placeholder={t("forms.question.optionPlaceholder", { index: oIdx + 1 })}
                    value={opt} onChange={(e) => onUpdateOption(oIdx, e.target.value)} />
                  <button onClick={() => onRemoveOption(oIdx)} className="text-gray-300 hover:text-red-400 transition-colors">
                    <Icon.X size={14} />
                  </button>
                </div>
              ))}
              <button onClick={onAddOption} className="flex items-center gap-1.5 text-xs text-primary-600 hover:text-primary-800 transition-colors">
                <Icon.Plus size={12} /> {t("forms.question.addOption")}
              </button>
            </div>
          )}

          <Checkbox label={t("forms.question.required")} checked={question.required}
            onChange={(e) => onUpdate({ required: e.target.checked })} size="sm" />
        </div>

        <button onClick={onRemove} className="text-gray-300 hover:text-red-400 transition-colors shrink-0 mt-1" title={t("forms.question.remove")}>
          <Icon.Trash size={15} />
        </button>
      </div>
    </div>
  );
}
