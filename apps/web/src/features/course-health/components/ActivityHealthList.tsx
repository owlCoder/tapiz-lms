import { CheckSquare, Progress } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { CourseHealthResult } from "@tapizlabs/sdk/course-health";
import { warningsFirst } from "../utils/warningsFirst";
import { HealthColumn } from "./HealthColumn";
import { SignalBadge } from "./SignalBadge";

export function ActivityHealthList({ activities }: { activities: CourseHealthResult["activities"] }) {
  const { t } = useTranslation("analytics");

  return (
    <HealthColumn
      title={t("courseHealth.activities.title")}
      icon={<CheckSquare size={16} />}
      count={activities.length}
      empty={{ title: t("courseHealth.activities.empty"), description: t("courseHealth.activities.subtitle") }}
    >
      {warningsFirst(activities, (item) => item.status === "warning").map((item) => (
        <li key={item.activityId} className="space-y-2 px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <p className="min-w-0 text-sm font-semibold wrap-break-word text-txt-1">{item.title}</p>
            <SignalBadge status={item.status} />
          </div>
          {item.completionPercent !== null && <Progress value={item.completionPercent} tone={item.status === "warning" ? "warning" : "accent"} />}
          <p className="text-xs text-txt-3">
            {item.completionPercent === null
              ? t("courseHealth.activities.notDue")
              : t("courseHealth.activities.completion", { submitted: item.submissions, eligible: item.eligibleStudents, percent: item.completionPercent })}
          </p>
        </li>
      ))}
    </HealthColumn>
  );
}
