// Single question card inside the form builder with move/delete controls.
import * as Icon from "../icons";
import { FormQuestion } from "../../models/forms/FormQuestion";
import { QuestionType } from "../../types/question";

const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: "text",     label: "Kratak tekst"   },
  { value: "textarea", label: "Dugačak tekst"  },
  { value: "number",   label: "Broj"           },
  { value: "select",   label: "Padajuća lista" },
];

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

export function FormQuestionCard({
  question,
  index,
  total,
  onUpdate,
  onRemove,
  onMove,
  onAddOption,
  onUpdateOption,
  onRemoveOption,
}: Props) {
  return (
    <div className="card" style={{ animation: "var(--animate-fade-in-up)" }}>
      <div className="flex items-start gap-3">
        {/* Move up/down + index */}
        <div className="flex flex-col items-center gap-1 pt-1 shrink-0">
          <button onClick={() => onMove(-1)} disabled={index === 0}
            className="text-gray-300 hover:text-gray-500 disabled:opacity-20 transition-colors" title="Pomeri gore">
            <Icon.ChevronUp size={14} />
          </button>
          <span className="text-xs text-gray-300 font-mono">{index + 1}</span>
          <button onClick={() => onMove(1)} disabled={index === total - 1}
            className="text-gray-300 hover:text-gray-500 disabled:opacity-20 transition-colors" title="Pomeri dole">
            <Icon.ChevronDown size={14} />
          </button>
        </div>

        {/* Question body */}
        <div className="flex-1 space-y-3 min-w-0">
          <div className="flex gap-2 flex-wrap">
            <input
              className="input-field flex-1 min-w-0"
              placeholder={`Pitanje ${index + 1}`}
              value={question.label}
              onChange={(e) => onUpdate({ label: e.target.value })}
            />
            <select
              className="input-field w-44 shrink-0"
              value={question.type}
              onChange={(e) => onUpdate({ type: e.target.value as QuestionType, options: [] })}
            >
              {QUESTION_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          {needsOptions(question.type) && (
            <div className="pl-1 space-y-2">
              <p className="text-xs font-medium text-gray-500">Opcije</p>
              {(question.options ?? []).map((opt, oIdx) => (
                <div key={oIdx} className="flex gap-2">
                  <input
                    className="input-field flex-1 text-sm py-1.5"
                    placeholder={`Opcija ${oIdx + 1}`}
                    value={opt}
                    onChange={(e) => onUpdateOption(oIdx, e.target.value)}
                  />
                  <button onClick={() => onRemoveOption(oIdx)} className="text-gray-300 hover:text-red-400 transition-colors">
                    <Icon.X size={14} />
                  </button>
                </div>
              ))}
              <button onClick={onAddOption}
                className="flex items-center gap-1.5 text-xs text-primary-600 hover:text-primary-800 transition-colors">
                <Icon.Plus size={12} /> Dodaj opciju
              </button>
            </div>
          )}

          <label className="flex items-center gap-2 cursor-pointer w-fit">
            <input
              type="checkbox"
              checked={question.required}
              onChange={(e) => onUpdate({ required: e.target.checked })}
              className="rounded"
            />
            <span className="text-xs text-gray-500">Obavezno polje</span>
          </label>
        </div>

        {/* Remove */}
        <button onClick={onRemove}
          className="text-gray-300 hover:text-red-400 transition-colors shrink-0 mt-1" title="Ukloni pitanje">
          <Icon.Trash size={15} />
        </button>
      </div>
    </div>
  );
}
