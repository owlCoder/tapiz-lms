import { useState } from "react";
import { validateFormula } from "../../../../helpers/scoreSheetHelpers";
import { Column } from "../../../../models/sheet/Column";
import { Check } from "../../../icons";
import { Button } from "../../../ui/Button";
import { FormulaSection } from "../../formula/FormulaSection";
import { ColumnTypeSelector } from "../ColumnTypeSelector";
import { BaseModal } from "./BaseModal";

interface EditColumnModalProps {
  col: Column;
  sheetColumns: Column[];
  onClose: () => void;
  onSave: (colId: number, updates: { name: string; type: string; maxPoints: number | null; formula: string | null }) => void;
}

export function EditColumnModal({ col, sheetColumns, onClose, onSave }: EditColumnModalProps) {
  const [name, setName] = useState(col.name);
  const [type, setType] = useState(col.type);
  const [maxPoints, setMaxPoints] = useState(col.maxPoints != null ? String(col.maxPoints) : "");
  const [formula, setFormula] = useState(col.formula ?? "");
  const [formulaError, setFormulaError] = useState<string | null>(null);

  const numCols = sheetColumns.filter((c) => c.type !== "text" && c.id !== col.id);
  const colIds = numCols.map((c) => c.id);

  const handleFormulaChange = (v: string) => {
    setFormula(v);
    setFormulaError(v.trim() ? validateFormula(v, colIds) : null);
  };

  const handleSave = () => {
    if (type === "formula") {
      const err = validateFormula(formula, colIds);
      if (err) {
        setFormulaError(err);
        return;
      }
    }
    onSave(col.id, {
      name: name.trim(),
      type,
      maxPoints: maxPoints ? Number(maxPoints) : null,
      formula: type === "formula" ? formula.trim() : null,
    });
  };

  const isValid = !!name.trim() && (type !== "formula" || (!formulaError && !!formula.trim()));

  return (
    <BaseModal isOpen onClose={onClose} title="Izmeni kolonu" showCloseButton>
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Naziv</label>
        <input autoFocus className="input-field" value={name} onChange={(e) => setName(e.target.value)} />
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Tip</label>
        <ColumnTypeSelector value={type} onChange={setType} />
      </div>

      {type === "number" && (
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Maks. poena (opciono)</label>
          <input type="number" className="input-field" placeholder="npr. 20" value={maxPoints} onChange={(e) => setMaxPoints(e.target.value)} />
        </div>
      )}

      {type === "formula" && (
        <FormulaSection numCols={numCols} formula={formula} formulaError={formulaError} onChange={handleFormulaChange} />
      )}

      <div className="flex gap-2 pt-1">
        <button onClick={onClose} className="flex-1 px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50">
          Otkaži
        </button>
        <Button variant="primary" fullWidth disabled={!isValid} onClick={handleSave} icon={<Check size={14} />}>
          Sačuvaj izmene
        </Button>
      </div>
    </BaseModal>
  );
}