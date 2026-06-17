import { Plus } from "@tapizlabs/ui";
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

function trimLabel(value: string, max = 12) {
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
    <div className="rounded-xl border border-border bg-ink-300/40 p-3">
      <label className="mb-3 block text-xs font-semibold uppercase tracking-wide text-txt-3">
        {t("quiz.scoreColumn")}{" "}
        <span className="normal-case font-normal text-txt-4">{t("quiz.scoreColumnOptional")}</span>
      </label>

      {sheets.length === 0 ? (
        <p className="py-2 text-xs text-txt-4">{t("quiz.noSheets")}</p>
      ) : (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              setForm((currentForm) => ({ ...currentForm, scoreColumnId: null }));
              setShowNewColumnForm(false);
            }}
            className="flex w-full items-center gap-3 py-1 text-left transition-colors"
          >
            <div
              className={`flex h-4 w-4 items-center justify-center border ${
                form.scoreColumnId === null ? "border-primary-300" : "border-border-hi"
              }`}
            >
              <div className={`h-2 w-2 ${form.scoreColumnId === null ? "bg-primary-300" : "bg-transparent"}`} />
            </div>
            <div>
              <p className={`text-sm ${form.scoreColumnId === null ? "text-primary-300" : "text-txt-2"}`}>
                {t("quiz.noScoreColumn")}
              </p>
            </div>
          </button>

          {scoreColumns.map((column) => {
            return (
              <button
                key={column.id}
                type="button"
                onClick={() => {
                  setForm((currentForm) => ({ ...currentForm, scoreColumnId: column.id }));
                  setShowNewColumnForm(false);
                }}
                className="flex w-full items-center gap-3 py-1 text-left transition-colors"
              >
                <div
                  className={`flex h-4 w-4 items-center justify-center border ${
                    form.scoreColumnId === column.id ? "border-primary-300" : "border-border-hi"
                  }`}
                >
                  <div className={`h-2 w-2 ${form.scoreColumnId === column.id ? "bg-primary-300" : "bg-transparent"}`} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-sm ${form.scoreColumnId === column.id ? "text-primary-300" : "text-txt-2"}`}>
                    {trimLabel(column.name)}
                    <span className="ml-2 text-xs text-txt-4">
                      {column.sheetName}
                      {column.maxPoints != null ? ` • ${column.maxPoints}` : ""}
                    </span>
                  </p>
                </div>
              </button>
            );
          })}

          {!showNewColumnForm ? (
            <button
              type="button"
              className="flex items-center gap-1.5 pt-1 text-xs text-primary-300"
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
