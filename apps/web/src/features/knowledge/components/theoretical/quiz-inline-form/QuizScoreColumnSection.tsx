import { RadioButton } from "../../../../../shared/components/ui/forms/RadioButton";
import { Plus } from "../../../../../shared/components/icons";
import { NewScoreColumnForm } from "../NewScoreColumnForm";
import type { QuizFormState, ScoreColumnOption } from "./types";

interface QuizScoreColumnSectionProps {
  t: (key: string) => string;
  form: QuizFormState;
  setForm: React.Dispatch<React.SetStateAction<QuizFormState>>;
  sheets: Array<{ id: number; name: string }>;
  scoreColumns: ScoreColumnOption[];
  showNewColumnForm: boolean;
  setShowNewColumnForm: React.Dispatch<React.SetStateAction<boolean>>;
}

function trimLabel(value: string, max: number) {
  if (value.length <= max) return value;
  return `${value.slice(0, max)}...`;
}

export function QuizScoreColumnSection({
  t,
  form,
  setForm,
  sheets,
  scoreColumns,
  showNewColumnForm,
  setShowNewColumnForm,
}: QuizScoreColumnSectionProps) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-txt-3">
        {t("quiz.scoreColumn")}{" "}
        <span className="normal-case font-normal text-txt-4">{t("quiz.scoreColumnOptional")}</span>
      </label>

      {sheets.length === 0 ? (
        <p className="py-2 text-xs text-txt-4">{t("quiz.noSheets")}</p>
      ) : (
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          <RadioButton
            name="scoreCol"
            label={t("quiz.noScoreColumn")}
            checked={form.scoreColumnId === null}
            onChange={() => {
              setForm((currentForm) => ({ ...currentForm, scoreColumnId: null }));
              setShowNewColumnForm(false);
            }}
            size="sm"
          />

          {scoreColumns.map((column) => {
            const label = `${trimLabel(column.name, 12)} - ${trimLabel(column.sheetName, 10)}${
              column.maxPoints != null ? ` (${column.maxPoints})` : ""
            }`;
            return (
              <RadioButton
                key={column.id}
                name="scoreCol"
                checked={form.scoreColumnId === column.id}
                onChange={() => {
                  setForm((currentForm) => ({ ...currentForm, scoreColumnId: column.id }));
                  setShowNewColumnForm(false);
                }}
                size="sm"
                label={label}
              />
            );
          })}

          {!showNewColumnForm ? (
            <button
              type="button"
              className="flex items-center gap-1.5 text-xs text-primary-300"
              onClick={() => setShowNewColumnForm(true)}
            >
              <Plus size={11} /> {t("quiz.newColumn")}
            </button>
          ) : (
            <NewScoreColumnForm
              sheets={sheets}
              onCreated={(columnId) => {
                setForm((currentForm) => ({ ...currentForm, scoreColumnId: columnId }));
                setShowNewColumnForm(false);
              }}
              onCancel={() => setShowNewColumnForm(false)}
            />
          )}
        </div>
      )}
    </div>
  );
}
