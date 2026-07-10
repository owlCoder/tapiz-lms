import { useNamespace } from "../../../../i18n/useNamespace";
import { Check, Plus, RefreshCw } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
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
  { value: ">" as const, symbol: ">" },
  { value: "<" as const, symbol: "<" },
  { value: ">=" as const, symbol: "≥" },
  { value: "<=" as const, symbol: "≤" },
  { value: "=" as const, symbol: "=" },
  { value: "!=" as const, symbol: "≠" },
];

interface ConditionCardProps {
  condition: FilterCondition;
  columns: Column[];
  onRemove: (id: string) => void;
  onUpdate: (id: string, patch: Partial<FilterCondition>) => void;
  t: (key: string, params?: Record<string, unknown>) => string;
  delayMs: number;
}

function ConditionCard({
  condition,
  columns,
  onRemove,
  onUpdate,
  t,
  delayMs,
}: ConditionCardProps) {
  return (
    <div
      className="rounded-lg grid grid-cols-[minmax(0,4.5rem)_minmax(0,1fr)_auto] items-end gap-2 border border-border-hi bg-ink-100 p-2.5 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,4.5rem)_minmax(0,1fr)_auto]"
      style={{
        animation: "var(--animate-slide-up-fade)",
        animationDelay: `${delayMs}ms`,
      }}
    >
      <label className="col-span-3 min-w-0 space-y-1 sm:col-span-1">
        <span className="label mb-0 block text-[11px]">{t("filter.columnLabel")}</span>
        <select
          value={condition.columnId}
          onChange={(e) => onUpdate(condition.id, { columnId: Number(e.target.value) })}
          className="input-field w-full"
        >
          {columns.map((column) => (
            <option key={column.id} value={column.id}>
              {column.name}
            </option>
          ))}
        </select>
      </label>

      <label className="min-w-0 space-y-1">
        <span className="label mb-0 block text-[11px]">{t("filter.operatorLabel")}</span>
        <select
          value={condition.operator}
          onChange={(e) => onUpdate(condition.id, { operator: e.target.value as FilterCondition["operator"] })}
          className="input-field w-full text-center font-semibold"
        >
          {OPERATOR_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.symbol}
            </option>
          ))}
        </select>
      </label>

      <label className="min-w-0 space-y-1">
        <span className="label mb-0 block text-[11px]">{t("filter.valueLabel")}</span>
        <input
          type="number"
          step="any"
          value={condition.value}
          onChange={(e) => onUpdate(condition.id, { value: e.target.value })}
          className="input-field w-full"
        />
      </label>

      <button
        type="button"
        onClick={() => onRemove(condition.id)}
        className="rounded-lg h-10 w-9 shrink-0 justify-self-end border border-border bg-ink-400 text-lg text-txt-2 transition-colors hover:border-warn/30 hover:bg-warn/8 hover:text-warn"
        aria-label={t("filter.reset")}
      >
        ×
      </button>
    </div>
  );
}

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
    <div className="space-y-3.5">
        <div
          className="rounded-lg flex flex-col gap-3 border border-border-hi bg-ink-100 p-3.5 lg:flex-row lg:items-start lg:justify-between"
          style={{
            borderColor: "var(--color-border-hi)",
          }}
        >
          <div className="min-w-0">
            <div className="label mb-1">{t("filter.title")}</div>
            <div className="text-sm text-txt-3">
              {hasConditions ? t("filter.helper") : t("filter.empty")}
            </div>
          </div>

          {hasConditions && (
            <div
              className={`inline-flex items-center gap-2 self-start rounded-full border px-3 py-1.5 text-sm ${
                matchCount > 0
                  ? "text-primary-500"
                  : "text-warn"
              }`}
              style={{
                animation: "var(--animate-scale-in)",
                borderColor:
                  matchCount > 0
                    ? "color-mix(in srgb, var(--color-primary-300) 30%, var(--color-border))"
                    : "color-mix(in srgb, var(--color-warn) 28%, var(--color-border))",
                background:
                  matchCount > 0
                    ? "color-mix(in srgb, var(--color-primary-100) 16%, var(--color-ink-100))"
                    : "color-mix(in srgb, var(--color-warn) 8%, var(--color-ink-100))",
              }}
            >
              <span className={`h-2 w-2 shrink-0 rounded-full ${matchCount > 0 ? "bg-primary-300 tz-pulse" : "bg-warn"}`} />
              <span className="text-[11px] font-semibold">
                {matchCount > 0 ? t("filter.matchCount", { count: matchCount }) : t("filter.matchCountZero")}
              </span>
            </div>
          )}
        </div>

        {hasConditions && filterState.conditions.length > 1 && (
          <div className="space-y-2">
            <div className="text-center">
              <span className="kicker text-txt-4">{t("filter.operatorLabel")}</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <div className="h-px flex-1 bg-primary-300/14" />
              <div className="rounded-lg inline-flex border border-border-hi bg-ink-200 p-1">
                <button
                  type="button"
                  onClick={() => onSetLogic("AND")}
                  className={`rounded-md px-3 py-1 text-[11px] font-semibold ${
                    filterState.logic === "AND" ? "bg-primary-300 text-black" : "text-txt-3 hover:text-txt-1"
                  }`}
                >
                  {t("filter.logicAnd")}
                </button>
                <button
                  type="button"
                  onClick={() => onSetLogic("OR")}
                  className={`rounded-md px-3 py-1 text-[11px] font-semibold ${
                    filterState.logic === "OR" ? "bg-primary-300 text-black" : "text-txt-3 hover:text-txt-1"
                  }`}
                >
                  {t("filter.logicOr")}
                </button>
              </div>
              <div className="h-px flex-1 bg-primary-300/14" />
            </div>
            <p className="text-center text-xs text-txt-3">
              {filterState.logic === "AND"
                ? t("filter.logicAndHint")
                : t("filter.logicOrHint")}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-2">
          {filterState.conditions.map((condition, index) => (
            <ConditionCard
              key={condition.id}
              condition={condition}
              columns={columns}
              onUpdate={onUpdate}
              onRemove={onRemove}
              t={t}
              delayMs={Math.min(index * 70, 240)}
            />
          ))}
        </div>

        {!hasConditions && (
          <div
            className="rounded-lg border border-dashed px-4 py-3.5 text-sm text-txt-3"
            style={{
              animation: "var(--animate-fade-in-up)",
              animationDelay: "80ms",
              borderColor: "color-mix(in srgb, var(--color-primary-300) 20%, var(--color-border))",
              background: "color-mix(in srgb, var(--color-primary-100) 5%, var(--color-ink-100))",
            }}
          >
            {t("filter.empty")}
          </div>
        )}

        <div
          className="flex flex-col gap-3 border-t pt-3.5 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between"
          style={{ borderColor: "color-mix(in srgb, var(--color-primary-300) 14%, var(--color-border))" }}
        >
          <Button
            variant="outline-primary"
            onClick={onAdd}
            icon={<Plus size={14} />}
            className="w-full sm:w-auto"
          >
            {t("filter.addCondition")}
          </Button>

          <div className="flex flex-col gap-3 sm:ml-auto sm:items-end">
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-end">
              <Button
                variant={filterState.active ? "primary" : "outline-primary"}
                disabled={!canActivate && !filterState.active}
                onClick={() => onSetActive(!filterState.active)}
                icon={<Check size={14} />}
                className="w-full sm:w-auto"
              >
                {t("filter.showInTable")}
              </Button>
              {showReset && (
                <Button
                  variant="outline-secondary"
                  onClick={onReset}
                  icon={<RefreshCw size={14} />}
                  className="w-full sm:w-auto"
                >
                  {t("filter.reset")}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
  );
}

