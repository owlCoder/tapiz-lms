// Smer and year filter bars for the enrollment panel.
import { smerStyle } from "../../../config/smerConfig";

// ── Smer filter ────────────────────────────────────────────────────────────────

interface SmerProps {
  smers: string[];
  active: Set<string>;
  onToggle: (s: string) => void;
}

export function SmerFilterBar({ smers, active, onToggle }: SmerProps) {
  if (smers.length <= 1) return null;
  return (
    <div className="flex flex-wrap gap-1.5 mb-1">
      {smers.map((s) => {
        const { bg, text } = smerStyle(s);
        const isActive = active.has(s);
        return (
          <button
            key={s}
            onClick={() => onToggle(s)}
            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border transition-all ${
              isActive
                ? `${bg} ${text} border-transparent`
                : "bg-white text-gray-400 border-gray-500 hover:border-gray-300"
            }`}
          >
            {s}
          </button>
        );
      })}
    </div>
  );
}

// ── Year filter ────────────────────────────────────────────────────────────────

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
                ? "bg-white text-primary-700 border-primary-700 hover:border-primary-800"
                : "bg-primary-100 text-primary-700 border-transparent"
            }`}
          >
            {year}
          </button>
        );
      })}
    </div>
  );
}
