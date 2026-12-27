interface OptionalAmountProps {
  label: string;
  value: number | null;
  min: number;
  max: number;
  step?: number;
  unit: string;
  placeholder: string;
  onChange: (value: number | null) => void;
}

/** A number that may be left empty, with its unit beside it. */
export function OptionalAmount({ label, value, min, max, step = 1, unit, placeholder, onChange }: OptionalAmountProps) {
  return (
    <span className="flex shrink-0 items-center gap-2">
      <input
        type="number"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        placeholder={placeholder}
        value={value ?? ""}
        // The lower limit is applied on leaving the field, so that "45" can be typed past "4".
        onChange={(e) => onChange(e.target.value === "" ? null : Math.min(max, Number(e.target.value)))}
        onBlur={() => value !== null && value < min && onChange(min)}
        className="input-field w-24 text-right font-mono"
      />
      <span className="w-8 text-xs text-txt-3">{unit}</span>
    </span>
  );
}
