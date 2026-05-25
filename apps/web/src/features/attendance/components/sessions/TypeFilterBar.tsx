import { SessionType, ALL_SESSION_TYPES, TYPE_COLORS, TYPE_ACTIVE_COLORS } from "../../../../constants/SessionTypes";

interface TypeFilterProps {
  active: SessionType | null;
  available: Set<SessionType>;
  onChange: (t: SessionType | null) => void;
}

export function TypeFilterBar({ active, available, onChange }: TypeFilterProps) {
  if (available.size < 2) return null;

  return (
    <div className="flex flex-wrap gap-2">
      <button
        onClick={() => onChange(null)}
        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
          active === null
            ? "bg-gray-900 text-white"
            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
        }`}
      >
        Svi vidovi
      </button>
      {ALL_SESSION_TYPES.filter((t) => available.has(t)).map((t) => {
        const isActive = active === t;
        const cls = isActive
          ? TYPE_ACTIVE_COLORS[t] ?? "bg-gray-200 text-gray-800 ring-1 ring-gray-400"
          : (TYPE_COLORS[t] ?? "bg-gray-100 text-gray-600") + " opacity-70 hover:opacity-100";
        return (
          <button
            key={t}
            onClick={() => onChange(isActive ? null : t)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${cls}`}
          >
            {t}
          </button>
        );
      })}
    </div>
  );
}