import { useState } from "react";
import { Calendar, History, Panel, SegmentedTabs } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { useMyActivity, useFacultyActivity } from "../hooks/useActivityLog";
import { ActivityTimeline } from "./ActivityTimeline";
import { Pagination } from "../../../shared/components/shared/Pagination";

interface ActivityTimelinePanelProps {
  mode?: "my" | "faculty";
}

const PAGE_SIZE = 5;

function useActivityData(mode: "my" | "faculty", days: number, page: number) {
  const my      = useMyActivity(days, page, PAGE_SIZE, mode === "my");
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

  return (
    <Panel
      title={t("activity.title")}
      icon={<History size={16} />}
      action={
        <SegmentedTabs
          items={([7, 14, 30] as const).map((d) => ({ id: String(d), label: t("activity.rangeDays", { count: d }), icon: <Calendar size={14} /> }))}
          activeId={String(days)}
          onChange={(id) => {
            setDays(Number(id));
            setPage(1);
          }}
        />
      }
    >
      <div className="border-t border-(--tapiz-card-border) p-4">
        <ActivityTimeline items={items} loading={isLoading} />
        {!isLoading && totalPages > 1 ? (
          <div className="mt-4">
            <Pagination page={page} totalPages={totalPages} onChange={setPage} totalItems={totalItems} pageSize={PAGE_SIZE} />
          </div>
        ) : null}
      </div>
    </Panel>
  );
}
