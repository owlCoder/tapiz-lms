import { Plus, Surface } from "@tapizlabs/ui";
import { NewScoreColumnForm } from "../../../../scoresheet";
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

/**
 * One selectable score column.
 *
 * A real `<input type="radio">` rather than a hand-drawn square: the options are mutually exclusive,
 * and the previous markup drew them as squares, which reads as a checkbox and so implies several can
 * be picked at once. Using the native input also brings arrow-key navigation within the group and
 * announces the choice to a screen reader, neither of which a styled `<div>` does.
 */
function ScoreColumnRow({
  selected,
  label,
  meta,
  onSelect,
}: {
  selected: boolean;
  label: string;
  meta?: string;
  onSelect: () => void;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 transition-colors ${
        selected ? "border-primary-300/50 bg-primary-300/8" : "border-transparent hover:bg-ink-100/60"
      }`}
    >
      <input
        type="radio"
        name="quiz-score-column"
        checked={selected}
        onChange={onSelect}
        className="size-4 shrink-0 accent-primary-300"
      />
      <span className="min-w-0 flex-1 truncate text-sm text-txt-1">
        {label}
        {meta ? <span className="ml-2 text-xs text-txt-4">{meta}</span> : null}
      </span>
    </label>
  );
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
  const select = (scoreColumnId: number | null) => {
    setForm((currentForm) => ({ ...currentForm, scoreColumnId }));
    setShowNewColumnForm(false);
  };

  return (
    <Surface radius="xl" padding="sm">
      <label className="mb-2 block text-xs font-semibold text-txt-3">
        {t("quiz.scoreColumn")}{" "}
        <span className="normal-case font-normal text-txt-4">{t("quiz.scoreColumnOptional")}</span>
      </label>

      {sheets.length === 0 ? (
        <p className="py-2 text-xs text-txt-4">{t("quiz.noSheets")}</p>
      ) : (
        <div className="space-y-0.5">
          <ScoreColumnRow
            selected={form.scoreColumnId === null}
            label={t("quiz.noScoreColumn")}
            onSelect={() => select(null)}
          />

          {scoreColumns.map((column) => (
            <ScoreColumnRow
              key={column.id}
              selected={form.scoreColumnId === column.id}
              // Full name, truncated by CSS rather than sliced at 12 characters. The old cut turned
              // "Dodatni poeni" into "Dodatni poen..." even with room to spare, and two columns
              // sharing a prefix became indistinguishable at exactly the moment the choice matters.
              label={column.name}
              meta={`${column.sheetName}${column.maxPoints != null ? ` • ${column.maxPoints}` : ""}`}
              onSelect={() => select(column.id)}
            />
          ))}

          {!showNewColumnForm ? (
            <button
              type="button"
              className="mt-1 flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-primary-300"
              onClick={() => setShowNewColumnForm(true)}
            >
              <Plus size={12} /> {t("quiz.newColumn")}
            </button>
          ) : (
            <div className="pt-1">
              <NewScoreColumnForm
                sheets={sheets}
                onCreated={(columnId) => {
                  setForm((currentForm) => ({ ...currentForm, scoreColumnId: columnId }));
                  setShowNewColumnForm(false);
                }}
                onCancel={() => setShowNewColumnForm(false)}
              />
            </div>
          )}
        </div>
      )}
    </Surface>
  );
}
