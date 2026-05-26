import { CheckCircle } from "../../../shared/components/icons";
import { useNamespace } from "../../../i18n/useNamespace";

interface SendNotificationSuccessProps {
  sent: number;
}

export function SendNotificationSuccess({ sent }: SendNotificationSuccessProps) {
  const { t } = useNamespace("notifications");

  return (
    <div className="flex flex-col items-center gap-3 py-6 text-center">
      <CheckCircle size={36} className="text-[var(--color-good)]" />
      <p className="text-sm font-semibold text-[var(--color-txt-1)]">{t("modal.successTitle")}</p>
      <p className="text-xs text-[var(--color-txt-3)]">
        {t("modal.successMessage", { count: sent, label: t("modal.studentLabel", { count: sent }) })}
      </p>
    </div>
  );
}

