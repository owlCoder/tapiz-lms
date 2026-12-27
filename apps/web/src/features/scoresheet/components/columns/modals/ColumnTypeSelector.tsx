// Segmented control for choosing between numeric, formula, and text column types.
import { FormulaIcon, NumberIcon, TextIcon, ToggleGroup } from "@tapizlabs/ui";
import { useNamespace } from "../../../../../i18n/useNamespace";

export type ColumnType = "number" | "text" | "formula";

interface ColumnTypeSelectorProps {
  value: ColumnType;
  onChange: (type: ColumnType) => void;
}

const ICONS = { number: <NumberIcon size={14} />, text: <TextIcon size={14} />, formula: <FormulaIcon size={14} /> };

export function ColumnTypeSelector({ value, onChange }: ColumnTypeSelectorProps) {
  const { t } = useNamespace("scoresheet");

  return (
    <ToggleGroup
      fullWidth
      value={value}
      onChange={(next) => onChange(next as ColumnType)}
      options={(["number", "text", "formula"] as const).map((type) => ({
        value: type,
        label: <span className="flex items-center justify-center gap-1.5">{ICONS[type]}{t(`colModal.types.${type}`)}</span>,
      }))}
    />
  );
}
