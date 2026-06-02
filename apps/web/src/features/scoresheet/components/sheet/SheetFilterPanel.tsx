import { useNamespace } from "../../../../i18n/useNamespace";
import type { Column } from "../../../../shared/models/Column";
import type { FilterCondition, FilterLogic, SheetFilterState } from "../../hooks/useSheetFilter";

interface SheetFilterPanelProps {
  columns: Column[];
  filterState: SheetFilterState;
  matchCount: number;
  onAdd: () => void;
  onRemove: (id: string) => void;
  onUpdate: (id: string, patch: Partial<FilterCondition>) => void;
  onSetLogic: (logic: FilterLogic) => void;
  onSetActive: (active: boolean) => void;
  onReset: () => void;
}

const OPERATOR_OPTIONS = [
  { value: ">" as const, labelKey: "gt" },
  { value: "<" as const, labelKey: "lt" },
  { value: ">=" as const, labelKey: "gte" },
  { value: "<=" as const, labelKey: "lte" },
  { value: "=" as const, labelKey: "eq" },
  { value: "!=" as const, labelKey: "neq" },
];

export function SheetFilterPanel({
  columns,
  filterState,
  matchCount,
  onAdd,
  onRemove,
  onUpdate,
  onSetLogic,
  onSetActive,
  onReset,
}: SheetFilterPanelProps) {
  const { t } = useNamespace("scoresheet");
  const hasConditions = filterState.conditions.length > 0;
  const canActivate = hasConditions && matchCount > 0;
  const showReset = hasConditions || filterState.active;

  return (
    <div className="card space-y-4 p-4" style={{ animation: "var(--animate-fade-in-up)" }}>
      {filterState.conditions.map((condition, index) => (
        <div key={condition.id} className="space-y-3">
          {index > 0 && filterState.conditions.length > 1 && (
            <div className="flex items-center justify-center gap-2">
              <div className="h-px flex-1 bg-border" />
              <div className="inline-flex rounded-full border border-border bg-ink-300 p-1">
                <button
                  type="button"
                  onClick={() => onSetLogic("AND")}
                  className={`rounded-full px-3 py-1 text-[11px] font-(--font-mono) ${
                    filterState.logic === "AND" ? "bg-primary-300 text-black" : "text-txt-3"
                  }`}
                >
                  {t("filter.logicAnd")}
                </button>
                <button
                  type="button"
                  onClick={() => onSetLogic("OR")}
                  className={`rounded-full px-3 py-1 text-[11px] font-(--font-mono) ${
                    filterState.logic === "OR" ? "bg-primary-300 text-black" : "text-txt-3"
                  }`}
                >
                  {t("filter.logicOr")}
                </button>
              </div>
              <div className="h-px flex-1 bg-border" />
            </div>
          )}

          <div className="grid gap-2 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
            <label className="space-y-1">
              <span className="kicker text-txt-4">{t("filter.columnLabel")}</span>
              <select
                value={condition.columnId}
                onChange={(e) => onUpdate(condition.id, { columnId: Number(e.target.value) })}
                className="w-full border border-border bg-ink-300 px-3 py-2 text-sm text-txt-1"
              >
                {columns.map((column) => (
                  <option key={column.id} value={column.id}>
                    {column.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="kicker text-txt-4">{t("filter.operatorLabel")}</span>
              <select
                value={condition.operator}
                onChange={(e) => onUpdate(condition.id, { operator: e.target.value as FilterCondition["operator"] })}
                className="w-full border border-border bg-ink-300 px-3 py-2 text-sm text-txt-1"
              >
                {OPERATOR_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(`filter.operators.${option.labelKey}`)}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="kicker text-txt-4">{t("filter.valueLabel")}</span>
              <input
                type="number"
                step="any"
                value={condition.value}
                onChange={(e) => onUpdate(condition.id, { value: e.target.value })}
                className="w-full border border-border bg-ink-300 px-3 py-2 text-sm text-txt-1"
              />
            </label>

            <div className="flex items-end">
              <button
                type="button"
                onClick={() => onRemove(condition.id)}
                className="h-10 w-10 border border-border bg-ink-300 text-lg text-txt-2 transition-colors hover:text-danger"
                aria-label={t("filter.reset")}
              >
                ×
              </button>
            </div>
          </div>
        </div>
      ))}

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onAdd}
          className="w-full border border-border-hi bg-ink-300 px-3 py-2 text-sm text-txt-1 transition-colors hover:border-primary-400 hover:text-primary-300 sm:w-auto"
        >
          + {t("filter.addCondition")}
        </button>

        <div className="flex flex-col gap-3 sm:ml-auto sm:items-end">
          {hasConditions && (
            <div className="text-sm text-txt-3">
              {matchCount > 0 ? t("filter.matchCount", { count: matchCount }) : t("filter.matchCountZero")}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!canActivate && !filterState.active}
              onClick={() => onSetActive(!filterState.active)}
              className="border border-border px-3 py-2 text-sm text-txt-1 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("filter.showInTable")}
            </button>
            {showReset && (
              <button
                type="button"
                onClick={onReset}
                className="border border-border px-3 py-2 text-sm text-txt-2 transition-colors hover:text-txt-1"
              >
                {t("filter.reset")}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
