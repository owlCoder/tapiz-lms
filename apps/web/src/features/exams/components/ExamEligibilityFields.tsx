import { useTranslation } from "react-i18next";
import type { CompareOp } from "@tapizlabs/sdk/exams";
import { Button, FieldLabel, Plus, Select, Trash } from "@tapizlabs/ui";
import type { EditableCondition, EligibilitySheet } from "./examTermForm.types";

/** Most common gate (`>=`) first; same vocabulary as the scoresheet formula engine. */
const OPERATORS: readonly CompareOp[] = [">=", ">", "<=", "<", "==", "!="];

interface ExamEligibilityFieldsProps {
  sheets: EligibilitySheet[];
  conditions: EditableCondition[];
  onChange: (index: number, patch: Partial<EditableCondition>) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
}

/** Point thresholds a student has to meet before they can register. */
export function ExamEligibilityFields({ sheets, conditions, onChange, onAdd, onRemove }: ExamEligibilityFieldsProps) {
  const { t } = useTranslation("subjects");
  const columnsFor = (sheetId: number | null) =>
    [...(sheets.find((s) => s.id === sheetId)?.columns ?? [])]
      .filter((c) => c.type !== "text")
      .sort((a, b) => a.position - b.position);

  return (
    <fieldset className="min-w-0 space-y-2">
      <legend className="text-sm font-semibold text-txt-1">{t("exams.form.eligibility.sectionTitle")}</legend>
      <p className="text-xs text-txt-4">{t("exams.form.eligibility.hint")}</p>
      {conditions.map((cond, index) => (
        <div key={index} className="grid grid-cols-2 items-end gap-2 rounded-xl border border-border p-3 sm:flex">
          {sheets.length > 1 && (
            <div className="col-span-2 min-w-0 sm:flex-1">
              <FieldLabel htmlFor={`condition-sheet-${index}`}>{t("exams.form.eligibility.sheetLabel")}</FieldLabel>
              <Select
                id={`condition-sheet-${index}`}
                className="w-full"
                value={cond.sheetId ?? ""}
                onChange={(e) => onChange(index, { sheetId: e.target.value ? Number(e.target.value) : null, columnId: null })}
              >
                <option value="">-</option>
                {sheets.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </div>
          )}
          <div className="col-span-2 min-w-0 sm:flex-1">
            <FieldLabel htmlFor={`condition-column-${index}`}>{t("exams.form.eligibility.columnLabel")}</FieldLabel>
            <Select
              id={`condition-column-${index}`}
              className="w-full"
              value={cond.columnId ?? ""}
              onChange={(e) => onChange(index, { columnId: e.target.value ? Number(e.target.value) : null })}
            >
              <option value="">-</option>
              {columnsFor(cond.sheetId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
          <div className="min-w-0 sm:w-24">
            <FieldLabel htmlFor={`condition-operator-${index}`}>{t("exams.form.eligibility.operatorLabel")}</FieldLabel>
            <Select id={`condition-operator-${index}`} className="w-full" value={cond.operator} onChange={(e) => onChange(index, { operator: e.target.value as CompareOp })}>
              {OPERATORS.map((op) => <option key={op} value={op}>{op}</option>)}
            </Select>
          </div>
          <div className="min-w-0 sm:w-24">
            <FieldLabel htmlFor={`condition-value-${index}`}>{t("exams.form.eligibility.thresholdLabel")}</FieldLabel>
            <input id={`condition-value-${index}`} type="number" className="input-field w-full" value={cond.thresholdValue} onChange={(e) => onChange(index, { thresholdValue: e.target.value })} />
          </div>
          <div className="col-span-2 flex justify-end">
            <Button type="button" variant="ghost" icon={<Trash size={16} />} aria-label={t("exams.form.eligibility.removeCondition")} title={t("exams.form.eligibility.removeCondition")} onClick={() => onRemove(index)} />
          </div>
        </div>
      ))}
      <Button type="button" variant="secondary" size="sm" icon={<Plus size={15} />} onClick={onAdd}>
        {t("exams.form.eligibility.addCondition")}
      </Button>
    </fieldset>
  );
}
