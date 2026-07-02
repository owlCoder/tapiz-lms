// Wrapper section that shows the formula input when a formula column is selected.
import { Column } from "../../../../shared/models/Column";
import { FormulaBuilder } from "./FormulaBuilder";
import { Info, Check } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

interface FormulaSectionProps {
  numCols: Column[];
  formula: string;
  formulaError: string | null;
  onChange: (formula: string) => void;
}

export function FormulaSection({ numCols, formula, formulaError, onChange }: FormulaSectionProps) {
  const { t } = useNamespace("scoresheet");

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-txt-2">{t("formula.label")}</label>
      <FormulaBuilder numCols={numCols} formula={formula} onChange={onChange} />

      {formulaError && (
        <p className="text-[11px] text-red-600 flex items-center gap-1">
          <Info size={10} /> {formulaError}
        </p>
      )}
      {formula && !formulaError && (
        <p className="text-[11px] text-emerald-600 flex items-center gap-1">
          <Check size={10} /> {t("formula.validFormula")}
        </p>
      )}

      <details className="group">
        <summary className="text-[10px] text-txt-3 cursor-pointer hover:text-txt-2 select-none">
          {t("formula.syntaxExamples")}
        </summary>
        <div className="mt-1.5 bg-ink-100 rounded-lg p-2.5 text-[10px] text-txt-2 space-y-1">
          <p>
            <span className="font-mono bg-ink-100 px-1 rounded border border-border">col7 + col8 + col9</span> — {t("formula.exampleSum")}
          </p>
          <p>
            <span className="font-mono bg-ink-100 px-1 rounded border border-border">SUM(col7, col8, col9)</span> — {t("formula.exampleSumFn")}
          </p>
          <p>
            <span className="font-mono bg-ink-100 px-1 rounded border border-border">IF(col7&gt;=91, 10, IF(col7&gt;=81, 9, ""))</span> — {t("formula.exampleGrades")}
          </p>
        </div>
      </details>
    </div>
  );
}

