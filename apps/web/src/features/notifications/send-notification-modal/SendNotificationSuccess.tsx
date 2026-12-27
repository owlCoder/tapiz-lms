import { CheckCircle, EmptyState } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";

interface SendNotificationSuccessProps {
  sent: number;
}

export function SendNotificationSuccess({ sent }: SendNotificationSuccessProps) {
  const { t } = useNamespace("notifications");

  return (
    <EmptyState
      size="compact"
      surface={false}
      icon={<CheckCircle size={22} />}
      title={t("modal.successTitle")}
      description={t("modal.successMessage", { count: sent, label: t("modal.studentLabel", { count: sent }) })}
    />
  );
}
