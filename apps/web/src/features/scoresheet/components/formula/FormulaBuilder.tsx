// Interactive formula input with column-reference buttons and operator palette.
import { Column } from "../../../../shared/models/Column";
import { FORMULA_OPERATORS } from "../../../../config/formulaOperators";
import { useNamespace } from "../../../../i18n/useNamespace";

interface FormulaBuilderProps {
  numCols: Column[];
  formula: string;
  onChange: (formula: string) => void;
}

export function FormulaBuilder({ numCols, formula, onChange }: FormulaBuilderProps) {
  const { t } = useNamespace("scoresheet");

  const insert = (text: string) => {
    onChange(formula + text);
  };

  return (
    <div className="space-y-2">
      {numCols.length > 0 && (
        <div>
          <p className="text-3xs font-medium text-txt-2 mb-1.5">
            {t("formula.clickColumnHint")}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {numCols.map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={() => insert(`col${col.id}`)}
                className={`px-2 py-1 rounded text-2xs font-medium border transition-all hover:scale-105 active:scale-95 ${
                  col.type === "formula"
                    ? "bg-(--tapiz-selected-soft) border-(--tapiz-selected-border) text-txt-1 hover:bg-(--tapiz-selected-soft)"
                    : "bg-good/10 border-good/25 text-good hover:bg-good/20"
                }`}
                title={t("formula.insertColumnTitle", { id: col.id, name: col.name })}
              >
                <span className="opacity-60 text-[0.5625rem] mr-0.5">
                  {col.type === "formula" ? "fx" : "#"}
                </span>
                {col.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <p className="text-3xs font-medium text-txt-2 mb-1.5">{t("formula.operatorsLabel")}</p>
        <div className="flex flex-wrap gap-1">
          {FORMULA_OPERATORS.map((op) => (
            <button
              key={op.label}
              type="button"
              onClick={() => insert(op.insert)}
              className="px-2 py-0.5 rounded text-2xs font-mono bg-ink-100 border border-border text-txt-2 hover:bg-ink-200 transition-colors"
            >
              {op.label}
            </button>
          ))}
        </div>
      </div>

      <input
        className="input-field font-mono text-xs w-full"
        placeholder={t("formula.placeholder")}
        value={formula}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
