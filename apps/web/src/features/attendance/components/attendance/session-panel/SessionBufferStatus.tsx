import { useTranslation } from "react-i18next";
import { InfoBanner } from "@tapizlabs/ui";
import type { SessionBufferStatus as BufferStatus } from "@tapizlabs/sdk/attendance";
import { dateLocale } from "../../../../../utils/date";

interface Props {
  status: BufferStatus & { fetchedAt: number };
}

/** One line about scans that were accepted but are not saved yet; warnings only when something is wrong. */
export function SessionBufferStatus({ status }: Props) {
  const { t } = useTranslation("attendance");
  if (!status.cacheAvailable) return <InfoBanner variant="warn" text={t("panel.bufferUnavailable")} />;
  if (status.lastFlushError) return <InfoBanner variant="warn" text={t("panel.bufferError")} />;

  const lastSave = status.lastFlushAt
    ? t("panel.bufferLastSave", { time: new Date(status.lastFlushAt).toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit" }) })
    : null;
  const pending = status.pending ?? 0;
  const minutes = status.oldestPendingAt ? Math.max(0, Math.floor((status.fetchedAt - new Date(status.oldestPendingAt).getTime()) / 60_000)) : 0;
  const summary = pending > 0
    ? `${t("panel.bufferPending", { count: pending })} (${t("panel.bufferOldest", { minutes })})`
    : t("panel.bufferSaved");

  return (
    <p role="status" className="text-xs text-txt-3">
      {summary}{lastSave ? ` · ${lastSave}` : ""}
    </p>
  );
}
