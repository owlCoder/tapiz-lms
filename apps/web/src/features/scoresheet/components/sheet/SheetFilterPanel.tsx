import { useNamespace } from "../../../../i18n/useNamespace";
import { Check, Intersect, Plus, Refresh } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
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
      className="space-y-3 border border-border-hi bg-ink-100 p-3 sm:p-3.5"
      style={{
        animation: "var(--animate-slide-up-fade)",
        animationDelay: `${delayMs}ms`,
      }}
    >
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(180px,0.85fr)]">
        <label className="space-y-1">
          <span className="label mb-0 block text-[13px]">{t("filter.columnLabel")}</span>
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

        <label className="space-y-1">
          <span className="label mb-0 block text-[13px]">{t("filter.operatorLabel")}</span>
          <select
            value={condition.operator}
            onChange={(e) => onUpdate(condition.id, { operator: e.target.value as FilterCondition["operator"] })}
            className="input-field w-full"
          >
            {OPERATOR_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(`filter.operators.${option.labelKey}`)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_44px]">
        <label className="space-y-1">
          <span className="label mb-0 block text-[13px]">{t("filter.valueLabel")}</span>
          <input
            type="number"
            step="any"
            value={condition.value}
            onChange={(e) => onUpdate(condition.id, { value: e.target.value })}
            className="input-field w-full"
          />
        </label>

        <div className="flex items-end">
          <button
            type="button"
            onClick={() => onRemove(condition.id)}
            className="h-[42px] w-full border border-border bg-ink-400 text-lg text-txt-2 transition-colors hover:border-red-100 hover:bg-red-50 hover:text-red-600 sm:w-11"
            aria-label={t("filter.reset")}
          >
            ×
          </button>
        </div>
      </div>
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
    <section
      className="form-panel p-4 sm:p-5"
      style={{
        animation: "var(--animate-fade-in-up)",
        borderColor: "var(--color-border-hi)",
        borderTopColor: "var(--color-primary-300)",
      }}
    >
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center bg-primary-50">
          <Intersect size={18} className="text-primary-600" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-gray-900">{t("filter.subtitle")}</h3>
          <p className="mt-0.5 text-xs text-primary-600">{t("filter.helper")}</p>
        </div>
      </div>

      <div className="space-y-3.5">
        <div
          className="flex flex-col gap-3 border border-border-hi bg-ink-100 p-3.5 lg:flex-row lg:items-start lg:justify-between"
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
              className={`inline-flex items-center gap-2 self-start border px-3 py-2 text-sm ${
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
              <span className="font-(--font-mono) text-[11px] tracking-[0.14em] uppercase">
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
              <div className="inline-flex border border-border-hi bg-ink-200 p-1">
                <button
                  type="button"
                  onClick={() => onSetLogic("AND")}
                  className={`px-3 py-1 text-[11px] font-(--font-mono) tracking-[0.14em] ${
                    filterState.logic === "AND" ? "bg-primary-300 text-black" : "text-txt-3 hover:text-txt-1"
                  }`}
                >
                  {t("filter.logicAnd")}
                </button>
                <button
                  type="button"
                  onClick={() => onSetLogic("OR")}
                  className={`px-3 py-1 text-[11px] font-(--font-mono) tracking-[0.14em] ${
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

        <div className="grid gap-3 2xl:grid-cols-3">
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
            className="border border-dashed px-4 py-3.5 text-sm text-txt-3"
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
                  icon={<Refresh size={14} />}
                  className="w-full sm:w-auto"
                >
                  {t("filter.reset")}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
