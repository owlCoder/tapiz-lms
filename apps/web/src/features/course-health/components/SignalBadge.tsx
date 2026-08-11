import { Badge } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { CourseHealthSignalStatus } from "@tapizlabs/sdk/course-health";

const variants = {
  healthy: "success",
  warning: "warning",
  insufficient_data: "muted",
  not_due: "info",
} as const;

export function SignalBadge({ status }: { status: CourseHealthSignalStatus }) {
  const { t } = useTranslation("analytics");
  return <Badge variant={variants[status]}>{t(`courseHealth.status.${status}`)}</Badge>;
}
