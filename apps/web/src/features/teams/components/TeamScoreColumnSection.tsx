import { Plus } from "@tapizlabs/ui";
import { NewScoreColumnForm } from "../../scoresheet";
import type { ScoreColumnOption } from "../../scoresheet";

interface TeamScoreColumnSectionProps {
  t: (key: string) => string;
  scoreColumnId: number | null;
  onSelect: (columnId: number | null) => void;
  sheets: Array<{ id: number; name: string }>;
  scoreColumns: ScoreColumnOption[];
  showNewColumnForm: boolean;
  setShowNewColumnForm: React.Dispatch<React.SetStateAction<boolean>>;
}

function trimLabel(value: string, max = 12) {
  if (value.length <= max) return value;
  return `${value.slice(0, max)}...`;
}

export function TeamScoreColumnSection({
  t,
  scoreColumnId,
  onSelect,
  sheets,
  scoreColumns,
  showNewColumnForm,
  setShowNewColumnForm,
}: TeamScoreColumnSectionProps) {
  return (
    <div className="rounded-xl border border-border bg-ink-300/40 p-3">
      <label className="mb-3 block text-xs font-semibold text-txt-3">
        {t("teams.scoreColumn.label")}{" "}
        <span className="normal-case font-normal text-txt-4">{t("teams.scoreColumn.optional")}</span>
      </label>

      {sheets.length === 0 ? (
        <p className="py-2 text-xs text-txt-4">{t("teams.scoreColumn.noSheets")}</p>
      ) : (
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              onSelect(null);
              setShowNewColumnForm(false);
            }}
            className="flex w-full items-center gap-3 py-1 text-left transition-colors"
          >
            <div
              className={`flex h-4 w-4 items-center justify-center border ${
                scoreColumnId === null ? "border-(--tapiz-selected-border)" : "border-border-hi"
              }`}
            >
              <div className={`h-2 w-2 ${scoreColumnId === null ? "bg-primary-300" : "bg-transparent"}`} />
            </div>
            <p className={`text-sm ${scoreColumnId === null ? "text-primary-300" : "text-txt-2"}`}>
              {t("teams.scoreColumn.none")}
            </p>
          </button>

          {scoreColumns.map((column) => (
            <button
              key={column.id}
              type="button"
              onClick={() => {
                onSelect(column.id);
                setShowNewColumnForm(false);
              }}
              className="flex w-full items-center gap-3 py-1 text-left transition-colors"
            >
              <div
                className={`flex h-4 w-4 items-center justify-center border ${
                  scoreColumnId === column.id ? "border-(--tapiz-selected-border)" : "border-border-hi"
                }`}
              >
                <div className={`h-2 w-2 ${scoreColumnId === column.id ? "bg-primary-300" : "bg-transparent"}`} />
              </div>
              <div className="min-w-0 flex-1">
                <p className={`truncate text-sm ${scoreColumnId === column.id ? "text-primary-300" : "text-txt-2"}`}>
                  {trimLabel(column.name)}
                  <span className="ml-2 text-xs text-txt-4">
                    {column.sheetName}
                    {column.maxPoints != null ? ` • ${column.maxPoints}` : ""}
                  </span>
                </p>
              </div>
            </button>
          ))}

          {!showNewColumnForm ? (
            <button
              type="button"
              className="flex items-center gap-1.5 pt-1 text-xs text-primary-300"
              onClick={() => setShowNewColumnForm(true)}
            >
              <Plus size={11} /> {t("teams.scoreColumn.newColumn")}
            </button>
          ) : (
            <NewScoreColumnForm
              sheets={sheets}
              onCreated={(columnId) => {
                onSelect(columnId);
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
