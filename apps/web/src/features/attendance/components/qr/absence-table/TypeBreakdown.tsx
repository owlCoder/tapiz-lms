import { ALL_SESSION_TYPES, TYPE_COLORS, type SessionType } from "../../../../../constants/SessionTypes";
import type { TypeBreakdownProps } from "./types";

export function TypeBreakdown({ byType }: TypeBreakdownProps) {
  const activeTypes = ALL_SESSION_TYPES.filter((type) => byType[type]?.total > 0);
  if (activeTypes.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1">
      {activeTypes.map((type) => {
        const { attended, total } = byType[type];
        const colorClass = TYPE_COLORS[type as SessionType] ?? "border border-border-hi text-txt-3";
        return (
          <span
            key={type}
            title={`${type}: ${attended}/${total}`}
            className={`inline-flex items-center gap-1 font-mono text-[9px] tracking-widest uppercase font-medium px-1.5 py-0.5 ${colorClass}`}
          >
            {type.split(" ")[0]}
            <span className="opacity-70">{attended}/{total}</span>
          </span>
        );
      })}
    </div>
  );
}
