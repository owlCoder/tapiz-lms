import { useId } from "react";

export function SInput({
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  disabled,
  autoComplete,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  disabled?: boolean;
  autoComplete?: string;
}) {
  const generatedId = useId();
  const inputId = `settings-field-${generatedId.replace(/:/g, "")}`;

  return (
    <div>
      <label htmlFor={inputId} className="mb-1.5 block text-xs font-semibold text-txt-2">
        {label}
      </label>
      <input
        id={inputId}
        type={type}
        value={value}
        disabled={disabled}
        autoComplete={autoComplete}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="input-field h-12 w-full rounded-xl"
      />
    </div>
  );
}
