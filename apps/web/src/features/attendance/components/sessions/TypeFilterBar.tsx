import { UserCheck, Clock } from "../../../../shared/components/icons";
import { SessionType, ALL_SESSION_TYPES, TYPE_COLORS, TYPE_ACTIVE_COLORS } from "../../../../constants/SessionTypes";

interface TypeFilterProps {
  active: SessionType | null;
  available: Set<SessionType>;
  onChange: (t: SessionType | null) => void;
}

export function TypeFilterBar({ active, available, onChange }: TypeFilterProps) {
  if (available.size < 2) return null;

  return (
    <div className="flex w-full overflow-x-auto">
      <div className="flex min-w-max gap-1 border border-border bg-ink-300 p-1">
      <button
        onClick={() => onChange(null)}
        className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition-all ${
          active === null
            ? "bg-ink-100 text-txt-1"
            : "text-txt-3 hover:text-txt-2"
        }`}
      >
        <UserCheck size={14} />
        Svi vidovi
      </button>
      {ALL_SESSION_TYPES.filter((t) => available.has(t)).map((t) => {
        const isActive = active === t;
        const cls = isActive
          ? TYPE_ACTIVE_COLORS[t] ?? "bg-ink-100 text-txt-1"
          : (TYPE_COLORS[t] ?? "text-txt-3") + " opacity-80 hover:opacity-100";
        return (
          <button
            key={t}
            onClick={() => onChange(isActive ? null : t)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition-all ${cls}`}
          >
            <Clock size={14} />
            {t}
          </button>
        );
      })}
      </div>
    </div>
  );
}
