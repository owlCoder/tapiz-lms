// Segmented control for choosing between numeric, formula, and text column types.
export type ColumnType = "number" | "text" | "formula";

interface ColumnTypeSelectorProps {
  value: ColumnType;
  onChange: (type: ColumnType) => void;
}

export function ColumnTypeSelector({ value, onChange }: ColumnTypeSelectorProps) {
  const types: { id: ColumnType; badge: string; label: string }[] = [
    { id: "number", badge: "#", label: "Broj" },
    { id: "text", badge: "T", label: "Tekst" },
    { id: "formula", badge: "fx", label: "Formula" },
  ];

  return (
    <div className="flex gap-2">
      {types.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-lg border text-xs font-medium transition-all ${
            value === t.id
              ? "border-(--tapiz-selected-border) bg-(--tapiz-bg-surface-muted) text-txt-2"
              : "border-border text-txt-2 hover:border-border"
          }`}
        >
          <span className="text-base font-bold">{t.badge}</span>
          {t.label}
        </button>
      ))}
    </div>
  );
}
