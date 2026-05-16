// Modal for renaming a column or editing its formula.
import { useState } from "react";
import { validateFormula } from "../../../../../utils/scoreSheet";
import { Column } from "../../../../../shared/models/Column";
import { Check, X, Edit } from "../../../../../shared/components/icons";
import { Button } from "../../../../../shared/components/ui/forms/Button";
import { FormulaSection } from "../../formula/FormulaSection";
import { ColumnTypeSelector } from "./ColumnTypeSelector";
import { BaseModal } from "../../../../../shared/components/ui/modals/BaseModal";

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
    <BaseModal
      isOpen
      onClose={onClose}
      title="Izmena kolone"
      subtitle="Izmena tipa kolone u tabeli"
      icon={<Edit size={18} className="text-primary-600" />}
    >
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Naziv</label>
          <input
            className="input-field"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Tip</label>
          <ColumnTypeSelector value={type} onChange={setType} />
        </div>

        {type === "number" && (
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Maks. poena (opciono)</label>
            <input
              type="number"
              className="input-field"
              placeholder="npr. 20"
              value={maxPoints}
              onChange={(e) => setMaxPoints(e.target.value)}
            />
          </div>
        )}

        {type === "formula" && (
          <FormulaSection
            numCols={numCols}
            formula={formula}
            formulaError={formulaError}
            onChange={handleFormulaChange}
          />
        )}

        <div className="flex gap-2 pt-2">
          <Button
            variant="primary"
            fullWidth
            disabled={!isValid}
            onClick={handleSave}
            icon={<Check size={16} />}
          >
            Potvrdi
          </Button>
          <Button variant="secondary" fullWidth onClick={onClose} icon={<X size={14} />}>
            Otkaži
          </Button>
        </div>
      </div>
    </BaseModal>
  );
}