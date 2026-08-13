import { Plus, Select, Surface } from "@tapizlabs/ui";
import { NewScoreColumnForm } from "../../../../../scoresheet";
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

/** Sentinel for "do not write a grade". A select's value is a string, and "" reads as unset. */
const NO_COLUMN = "";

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
    <Surface radius="xl" padding="sm">
      <label className="mb-2 block text-xs font-semibold text-txt-3" htmlFor="quiz-score-column">
        {t("quiz.scoreColumn")}{" "}
        <span className="normal-case font-normal text-txt-4">{t("quiz.scoreColumnOptional")}</span>
      </label>

      {sheets.length === 0 ? (
        <p className="py-2 text-xs text-txt-4">{t("quiz.noSheets")}</p>
      ) : (
        <div className="space-y-2">
          {/*
            A select rather than a radio list: the number of score columns is data, and a subject
            late in the semester has many. A vertical radio list grows without bound inside the side
            panel and pushes everything after it out of reach, while the choice itself is still just
            one value. The sheet name and max points ride along in the option label, so the column
            stays identifiable when two sheets reuse a name.
          */}
          <Select
            id="quiz-score-column"
            value={form.scoreColumnId != null ? String(form.scoreColumnId) : NO_COLUMN}
            onChange={(event) => {
              const raw = event.target.value;
              setForm((currentForm) => ({
                ...currentForm,
                scoreColumnId: raw === NO_COLUMN ? null : Number(raw),
              }));
              setShowNewColumnForm(false);
            }}
          >
            <option value={NO_COLUMN}>{t("quiz.noScoreColumn")}</option>
            {scoreColumns.map((column) => (
              <option key={column.id} value={column.id}>
                {column.name}
                {` · ${column.sheetName}`}
                {column.maxPoints != null ? ` • ${column.maxPoints}` : ""}
              </option>
            ))}
          </Select>

          {!showNewColumnForm ? (
            <button
              type="button"
              className="flex items-center gap-1.5 py-1 text-xs font-semibold text-primary-300"
              onClick={() => setShowNewColumnForm(true)}
            >
              <Plus size={12} /> {t("quiz.newColumn")}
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
    </Surface>
  );
}
