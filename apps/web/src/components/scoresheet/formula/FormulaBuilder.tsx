import { Column } from "../../../models/sheet/Column";

interface FormulaBuilderProps {
  numCols: Column[];          // kolone koje se mogu koristiti u formuli
  formula: string;
  onChange: (formula: string) => void;
}

export function FormulaBuilder({ numCols, formula, onChange }: FormulaBuilderProps) {
  const insert = (text: string) => {
    onChange(formula + text);
  };

  const operators = ["+", "-", "*", "/", ">=", "<=", "<>\"\"", "SUM()", "IF(,,)"];

  return (
    <div className="space-y-2">
      {/* Column buttons */}
      {numCols.length > 0 && (
        <div>
          <p className="text-[10px] font-medium text-gray-500 mb-1.5">
            Klikni kolonu da je dodaš u formulu:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {numCols.map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={() => insert(`col${col.id}`)}
                className={`px-2 py-1 rounded text-[11px] font-medium border transition-all hover:scale-105 active:scale-95 ${
                  col.type === "formula"
                    ? "bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100"
                    : "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                }`}
                title={`Umetni col${col.id} (${col.name})`}
              >
                <span className="opacity-60 text-[9px] mr-0.5">
                  {col.type === "formula" ? "fx" : "#"}
                </span>
                {col.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Operator buttons */}
      <div>
        <p className="text-[10px] font-medium text-gray-500 mb-1.5">Operatori:</p>
        <div className="flex flex-wrap gap-1">
          {operators.map((op) => (
            <button
              key={op}
              type="button"
              onClick={() => insert(op === "SUM()" ? "SUM(" : op === "IF(,,)" ? "IF(" : op)}
              className="px-2 py-0.5 rounded text-[11px] font-mono bg-gray-100 border border-gray-200 text-gray-600 hover:bg-gray-200 transition-colors"
            >
              {op}
            </button>
          ))}
        </div>
      </div>

      {/* Formula input */}
      <input
        className="input-field font-mono text-xs w-full"
        placeholder={'npr. col7 + col8 ili IF(col7<>"", col7, "")'}
        value={formula}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}