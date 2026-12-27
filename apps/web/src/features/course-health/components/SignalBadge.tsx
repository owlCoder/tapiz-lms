import { StatusBadge } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { CourseHealthSignalStatus } from "@tapizlabs/sdk/course-health";

const variants = {
  healthy: "success",
  warning: "warning",
  insufficient_data: "inactive",
  not_due: "info",
} as const;

export function SignalBadge({ status }: { status: CourseHealthSignalStatus }) {
  const { t } = useTranslation("analytics");
  return <StatusBadge variant={variants[status]} label={t(`courseHealth.status.${status}`)} />;
}
