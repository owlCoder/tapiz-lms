// Modal for renaming a column or editing its formula.
import { useState } from "react";
import { useNamespace } from "../../../../../i18n/useNamespace";
import { validateFormula } from "../../../../../utils/scoreSheet";
import { Column } from "../../../../../shared/models/Column";
import { Check, X, Edit } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { FormulaSection } from "../../formula/FormulaSection";
import { ColumnTypeSelector, ColumnType } from "./ColumnTypeSelector";
import { SidePanel } from "@tapizlabs/ui";

interface EditColumnModalProps {
  col: Column | null;
  sheetColumns: Column[];
  onClose: () => void;
  onSave: (colId: number, updates: { name: string; type: string; maxPoints: number | null; passThreshold: number | null; formula: string | null }) => void;
}

export function EditColumnModal({ col, sheetColumns, onClose, onSave }: EditColumnModalProps) {
  const { t } = useNamespace("scoresheet");
  // Keep the last edited column so the panel still renders its data while sliding out.
  const [activeCol, setActiveCol] = useState<Column | null>(col);
  const [name, setName] = useState("");
  const [type, setType] = useState<ColumnType>("number");
  const [maxPoints, setMaxPoints] = useState("");
  const [passThreshold, setPassThreshold] = useState("");
  const [formula, setFormula] = useState("");
  const [formulaError, setFormulaError] = useState<string | null>(null);
  // Seed form state from the column when a new one is opened (panel stays mounted for the
  // close animation, so we react to col identity changes during render).
  const [prevColId, setPrevColId] = useState<number | null>(col?.id ?? null);
  if (col && col.id !== prevColId) {
    setPrevColId(col.id);
    setActiveCol(col);
    setName(col.name);
    setType(col.type);
    setMaxPoints(col.maxPoints != null ? String(col.maxPoints) : "");
    setPassThreshold(col.passThreshold != null ? String(col.passThreshold) : "");
    setFormula(col.formula ?? "");
    setFormulaError(null);
  } else if (!col && prevColId !== null) {
    setPrevColId(null);
  }

  const numCols = sheetColumns.filter((c) => c.type !== "text" && c.id !== activeCol?.id);
  const colIds = numCols.map((c) => c.id);

  const handleFormulaChange = (v: string) => {
    setFormula(v);
    setFormulaError(v.trim() ? validateFormula(v, colIds) : null);
  };

  const handleSave = () => {
    if (!activeCol) return;
    if (type === "formula") {
      const err = validateFormula(formula, colIds);
      if (err) {
        setFormulaError(err);
        return;
      }
    }
    onSave(activeCol.id, {
      name: name.trim(),
      type,
      maxPoints: maxPoints ? Number(maxPoints) : null,
      passThreshold: passThreshold ? Number(passThreshold) : null,
      formula: type === "formula" ? formula.trim() : null,
    });
  };

  const isValid = !!name.trim() && (type !== "formula" || (!formulaError && !!formula.trim()));

  return (
    <SidePanel
      isOpen={col !== null}
      onClose={onClose}
      title={t("colModal.editTitle")}
      subtitle={t("colModal.editSubtitle")}
      icon={<Edit size={18} className="text-primary-300" />}
      closeLabel={t("colModal.cancelBtn")}
      footer={
        <div className="flex gap-2">
          <Button
            variant="primary"
            fullWidth
            disabled={!isValid}
            onClick={handleSave}
            icon={<Check size={16} />}
          >
            {t("colModal.confirmBtn")}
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
