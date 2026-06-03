import { useState } from "react";
import { useMyActivity } from "../hooks/useActivityLog";
import { ActivityTimeline } from "./ActivityTimeline";

export function ActivityTimelinePanel() {
  const [days, setDays] = useState(7);
  const { data = [], isLoading } = useMyActivity(days);

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <span className="text-sm font-medium" style={{ color: "var(--color-txt-1)" }}>
          Nedavna aktivnost
        </span>
        <div className="ml-auto flex gap-1">
          {([7, 14, 30] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className="rounded px-2 py-1 text-xs transition-colors"
              style={{
                background: days === d ? "var(--color-primary-300)" : "var(--color-surface-2)",
                color:      days === d ? "#000" : "var(--color-txt-2)",
              }}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>
      <ActivityTimeline items={data} loading={isLoading} />
    </div>
  );
}
