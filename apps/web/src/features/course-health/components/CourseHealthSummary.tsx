import { useTranslation } from "react-i18next";
import type { CourseHealthResult } from "@tapizlabs/sdk/course-health";
import { StatTiles } from "../../../shared/components/ui/StatTiles";

/** The numbers above the signals. */
export function CourseHealthSummary({ health }: { health: CourseHealthResult }) {
  const { t } = useTranslation("analytics");

  return (
    <StatTiles
      items={[
        { label: t("courseHealth.summary.warnings"), value: health.summary.warningCount, hint: t("courseHealthUi.warningsHint"), tone: health.summary.warningCount > 0 ? "warn" : "good" },
        { label: t("courseHealth.summary.enrolled"), value: health.enrolledStudents, hint: t("courseHealthUi.enrolledHint") },
        { label: t("courseHealth.summary.dueActivities"), value: health.summary.dueActivities, hint: t("courseHealthUi.dueHint") },
        { label: t("courseHealth.summary.upcoming"), value: health.summary.upcomingDeadlines, hint: t("courseHealthUi.upcomingHint") },
      ]}
    />
  );
}
