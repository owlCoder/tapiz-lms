// Wrapper section that shows the formula input when a formula column is selected.
import { Column } from "../../../../shared/models/Column";
import { FormulaBuilder } from "./FormulaBuilder";
import { Info, Check } from "../../../../shared/components/icons";

interface FormulaSectionProps {
  numCols: Column[];
  formula: string;
  formulaError: string | null;
  onChange: (formula: string) => void;
}

export function FormulaSection({ numCols, formula, formulaError, onChange }: FormulaSectionProps) {
  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-gray-600">Formula</label>
      <FormulaBuilder numCols={numCols} formula={formula} onChange={onChange} />

      {formulaError && (
        <p className="text-[11px] text-red-600 flex items-center gap-1">
          <Info size={10} /> {formulaError}
        </p>
      )}
      {formula && !formulaError && (
        <p className="text-[11px] text-emerald-600 flex items-center gap-1">
          <Check size={10} /> Formula je validna
        </p>
      )}

      <details className="group">
        <summary className="text-[10px] text-gray-400 cursor-pointer hover:text-gray-600 select-none">
          Primeri sintakse ?
        </summary>
        <div className="mt-1.5 bg-gray-50 rounded-lg p-2.5 text-[10px] text-gray-500 space-y-1">
          <p>
            <span className="font-mono bg-white px-1 rounded border border-gray-200">col7 + col8 + col9</span> — sabiranje
          </p>
          <p>
            <span className="font-mono bg-white px-1 rounded border border-gray-200">SUM(col7, col8, col9)</span> — isto, zbir
          </p>
          <p>
            <span className="font-mono bg-white px-1 rounded border border-gray-200">IF(col7&gt;=91, 10, IF(col7&gt;=81, 9, ""))</span> — ocene
          </p>
        </div>
      </details>
    </div>
  );
}
