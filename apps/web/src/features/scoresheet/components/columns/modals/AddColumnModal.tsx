// Modal for adding a new column to a score sheet.
import { useState } from "react";
import { useNamespace } from "../../../../../i18n/useNamespace";
import { validateFormula } from "../../../../../utils/scoreSheet";
import { Column } from "../../../../../shared/models/Column";
import { X, Plus } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { FormulaSection } from "../../formula/FormulaSection";
import { ColumnTypeSelector, ColumnType } from "./ColumnTypeSelector";
import { SidePanel } from "@tapizlabs/ui";

interface AddColumnModalProps {
  isOpen: boolean;
  sheetColumns: Column[];
  onClose: () => void;
  onAdd: (name: string, type: string, maxPoints: number | null, passThreshold: number | null, formula: string | null) => void;
}

export function AddColumnModal({ isOpen, sheetColumns, onClose, onAdd }: AddColumnModalProps) {
  const { t } = useNamespace("scoresheet");
  const [name, setName] = useState("");
  const [type, setType] = useState<ColumnType>("number");
  const [maxPoints, setMaxPoints] = useState("");
  const [passThreshold, setPassThreshold] = useState("");
  const [formula, setFormula] = useState("");
  const [formulaError, setFormulaError] = useState<string | null>(null);
  // Reset form when the panel opens (it stays mounted for the close animation).
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setName(""); setType("number"); setMaxPoints(""); setPassThreshold(""); setFormula(""); setFormulaError(null);
    }
  }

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
    onAdd(name.trim(), type, maxPoints ? Number(maxPoints) : null, passThreshold ? Number(passThreshold) : null, formula.trim() || null);
  };

  const isValid = !!name.trim() && (type !== "formula" || (!formulaError && !!formula.trim()));

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title={t("colModal.addTitle")}
      subtitle={t("colModal.addSubtitle")}
      icon={<Plus size={18} className="text-primary-300" />}
      closeLabel={t("colModal.cancelBtn")}
      footer={
        <div className="flex gap-2">
          <Button
            variant="primary"
            fullWidth
            disabled={!isValid}
            onClick={handleAdd}
            icon={<Plus size={14} />}
          >
            {t("colModal.addBtn")}
          </Button>
          <Button variant="secondary" fullWidth onClick={onClose} icon={<X size={14} />}>
            {t("colModal.cancelBtn")}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-txt-2 mb-1">{t("colModal.nameLabel")}</label>
          <input
            className="input-field"
            placeholder={t("colModal.namePlaceholder")}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-txt-2 mb-1">{t("colModal.typeLabel")}</label>
          <ColumnTypeSelector value={type} onChange={setType} />
        </div>

        {type === "number" && (
          <>
            <div>
              <label className="block text-xs font-medium text-txt-2 mb-1">{t("colModal.maxPointsLabel")}</label>
              <input
                type="number"
                className="input-field"
                placeholder={t("colModal.maxPointsPlaceholder")}
                value={maxPoints}
                onChange={(e) => setMaxPoints(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-txt-2 mb-1">{t("colModal.passThresholdLabel")}</label>
              <input
                type="number"
                className="input-field"
                placeholder={t("colModal.passThresholdPlaceholder")}
                value={passThreshold}
                onChange={(e) => setPassThreshold(e.target.value)}
              />
              {maxPoints && !passThreshold && (
                <p className="mt-1 text-[11px] text-txt-3">
                  {t("colModal.passThresholdHint", { value: Math.round(Number(maxPoints) * 0.51 * 100) / 100 })}
                </p>
              )}
            </div>
          </>
        )}

        {type === "formula" && (
          <FormulaSection
            numCols={numCols}
            formula={formula}
            formulaError={formulaError}
            onChange={handleFormulaChange}
          />
        )}
      </div>
    </SidePanel>
  );
}
