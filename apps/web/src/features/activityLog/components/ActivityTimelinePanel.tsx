import { useState } from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { useMyActivity, useFacultyActivity } from "../hooks/useActivityLog";
import { ActivityTimeline } from "./ActivityTimeline";
import { Pagination } from "../../../shared/components/shared/Pagination";

interface ActivityTimelinePanelProps {
  mode?: "my" | "faculty";
}

const PAGE_SIZE = 5;

function useActivityData(mode: "my" | "faculty", days: number, page: number) {
  const my      = useMyActivity(days, page, PAGE_SIZE);
  const faculty = useFacultyActivity(days, page, PAGE_SIZE, mode === "faculty");
  return mode === "faculty" ? faculty : my;
}

export function ActivityTimelinePanel({ mode = "my" }: ActivityTimelinePanelProps) {
  const { t } = useNamespace("dashboard");
  const [days, setDays] = useState(7);
  const [page, setPage] = useState(1);
  const { data, isLoading } = useActivityData(mode, days, page);

  const items = data?.data ?? [];
  const totalPages = data?.totalPages ?? 1;
  const totalItems = data?.total ?? 0;

  const handleRangeChange = (nextDays: 7 | 14 | 30) => {
    setDays(nextDays);
    setPage(1);
  };

  return (
    <div className="rounded-xl border border-border/70 bg-ink-200 p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <span className="text-sm font-medium text-txt-1">{t("activity.title")}</span>
        <div className="ml-auto flex gap-1">
          {([7, 14, 30] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleRangeChange(d)}
              className={`rounded-md px-2 py-1 text-xs transition-colors ${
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
      <ActivityTimeline items={items} loading={isLoading} />
      {!isLoading && totalPages > 1 ? (
        <div className="mt-4 pt-2">
          <Pagination
            page={page}
            totalPages={totalPages}
            onChange={setPage}
            totalItems={totalItems}
            pageSize={PAGE_SIZE}
          />
        </div>
      ) : null}
    </div>
  );
}
