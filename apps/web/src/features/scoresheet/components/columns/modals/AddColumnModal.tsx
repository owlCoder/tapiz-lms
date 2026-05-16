// Modal for adding a new column to a score sheet.
import { useState } from "react";
import { validateFormula } from "../../../../../utils/scoreSheet";
import { Column } from "../../../../../shared/models/Column";
import { X, Plus } from "../../../../../shared/components/icons";
import { Button } from "../../../../../shared/components/ui/forms/Button";
import { FormulaSection } from "../../formula/FormulaSection";
import { ColumnTypeSelector, ColumnType } from "./ColumnTypeSelector";
import { BaseModal } from "../../../../../shared/components/ui/modals/BaseModal";

interface AddColumnModalProps {
  sheetColumns: Column[];
  onClose: () => void;
  onAdd: (name: string, type: string, maxPoints: number | null, formula: string | null) => void;
}

export function AddColumnModal({ sheetColumns, onClose, onAdd }: AddColumnModalProps) {
  const [name, setName] = useState("");
  const [type, setType] = useState<ColumnType>("number");
  const [maxPoints, setMaxPoints] = useState("");
  const [formula, setFormula] = useState("");
  const [formulaError, setFormulaError] = useState<string | null>(null);

  const numCols = sheetColumns.filter((c) => c.type !== "text");
  const colIds = numCols.map((c) => c.id);

  const handleFormulaChange = (v: string) => {
    setFormula(v);
    setFormulaError(v.trim() ? validateFormula(v, colIds) : null);
  };

  const handleAdd = () => {
    if (type === "formula") {
      const err = validateFormula(formula, colIds);
      if (err) {
        setFormulaError(err);
        return;
      }
    }
    onAdd(name.trim(), type, maxPoints ? Number(maxPoints) : null, formula.trim() || null);
  };

  const isValid = !!name.trim() && (type !== "formula" || (!formulaError && !!formula.trim()));

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      title="Dodavanje kolone"
      subtitle="Kreiranje nove kolone u tabeli"
      icon={<Plus size={18} className="text-primary-600" />}
    >
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Naziv</label>
          <input
            className="input-field"
            placeholder="npr. Ocena"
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
            onClick={handleAdd}
            icon={<Plus size={14} />}
          >
            Dodaj
          </Button>
          <Button variant="secondary" fullWidth onClick={onClose} icon={<X size={14} />}>
            Otkaži
          </Button>
        </div>
      </div>
    </BaseModal>
  );
}