import { useState } from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { useMyActivity, useFacultyActivity } from "../hooks/useActivityLog";
import { ActivityTimeline } from "./ActivityTimeline";

interface ActivityTimelinePanelProps {
  mode?: "my" | "faculty";
}

function useActivityData(mode: "my" | "faculty", days: number) {
  const my      = useMyActivity(days);
  const faculty = useFacultyActivity(days, mode === "faculty");
  return mode === "faculty" ? faculty : my;
}

export function ActivityTimelinePanel({ mode = "my" }: ActivityTimelinePanelProps) {
  const { t } = useNamespace("dashboard");
  const [days, setDays] = useState(7);
  const { data = [], isLoading } = useActivityData(mode, days);

  return (
    <div className="bg-ink-200 border border-border p-4">
      <div className="mb-3 flex items-center gap-2">
        <span className="text-sm font-medium text-txt-1">{t("activity.title")}</span>
        <div className="ml-auto flex gap-1">
          {([7, 14, 30] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`px-2 py-1 text-xs transition-colors ${
                days === d
                  ? "bg-primary-300 text-ink-000"
                  : "bg-ink-300 text-txt-2 hover:bg-ink-400"
              }`}
            >
              {t("activity.rangeDays", { count: d })}
            </button>
          ))}
        </div>
      </div>
      <ActivityTimeline items={data} loading={isLoading} />
    </div>
  );
}
