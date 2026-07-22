import { useState } from "react";
import { useTranslation } from "react-i18next";
import { InfoBanner, X } from "@tapizlabs/ui";
import { useMaintenance } from "../../../features/dashboard/hooks/useMaintenance";

/** Announces a future maintenance window to every user (not just super_admin) — a heads-up, not
 *  a countdown to auto-start. Dismissed state is keyed per `scheduledStartAt` in sessionStorage,
 *  so a new announcement re-shows even if the previous one was dismissed. */
export function MaintenanceScheduleBanner() {
  const { t } = useTranslation("dashboard");
  const { scheduledStartAt, scheduledDurationMinutes, scheduledMessage } = useMaintenance();
  const [now, setNow] = useState(() => Date.now());

  const storageKey = scheduledStartAt ? `maintenance-banner-dismissed-${scheduledStartAt}` : null;
  const dismissedKey = storageKey ? sessionStorage.getItem(storageKey) : null;

  if (!scheduledStartAt || scheduledStartAt <= now) return null;
  if (storageKey && dismissedKey === storageKey) return null;

  const dismiss = () => {
    if (!storageKey) return;
    sessionStorage.setItem(storageKey, storageKey);
    setNow(Date.now());
  };

  const text = t("maintenance.bannerText", {
    date: new Date(scheduledStartAt).toLocaleString(),
    duration: scheduledDurationMinutes,
  });

  return (
    <div className="relative">
      <InfoBanner variant="warn" text={scheduledMessage ? `${text} ${scheduledMessage}` : text} />
      <button
        onClick={dismiss}
        aria-label={t("maintenance.bannerDismiss")}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-txt-3 hover:text-txt-1 transition-colors"
      >
        <X size={14} />
      </button>
    </div>
  );
}
