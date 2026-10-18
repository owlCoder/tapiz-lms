interface YearProps {
  years: number[];
  active: Set<number>;
  onToggle: (year: number) => void;
}

export function YearFilterBar({ years, active, onToggle }: YearProps) {
  if (years.length <= 1) return null;
  return (
    <div className="flex flex-wrap gap-1.5 mb-2">
      {years.map((year) => {
        const isActive = active.has(year);
        return (
          <button
            key={year}
            onClick={() => onToggle(year)}
            className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold border transition-all ${
              isActive
                ? "bg-ink-100 text-primary-300 border-(--tapiz-selected-border) hover:border-border-hi"
                : "bg-(--tapiz-bg-surface-muted) text-txt-2 border-transparent"
            }`}
          >
            {year}
          </button>
        );
      })}
    </div>
  );
}
