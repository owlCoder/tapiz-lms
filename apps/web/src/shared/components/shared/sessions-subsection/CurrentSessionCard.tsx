import type { AuthUser } from "../../../../models/auth/AuthUser";
import { DeviceIcon } from "./DeviceIcon";
import { SessionMetricCell } from "./SessionMetricCell";
import type { SessionInfo, TranslationFn } from "./types";
import { formatRelativeTime, resolveDeviceLabel } from "./utils";
import { dateLocale } from "../../../../utils/date";

type CurrentSessionCardProps = {
  session: SessionInfo | null;
  timeRemaining: string;
  user: AuthUser | null;
  t: TranslationFn;
};

export function CurrentSessionCard({ session, timeRemaining, user, t }: CurrentSessionCardProps) {
  if (!session) {
    return (
      <div className="border border-border bg-ink-200 py-6 text-center text-sm text-txt-3">
        {t("shared.sessionUnavailable")}
      </div>
    );
  }

  const isExpiringSoon = timeRemaining === t("shared.timeExpired") || timeRemaining === t("shared.timeExpiringSoon");

  return (
    <div className="border border-border-hi border-t-2 border-t-primary-300 bg-ink-300">
      <div className="flex items-start gap-3 border-b border-border px-3.5 py-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center border border-primary-300 bg-(--color-icon-bg) text-primary-300">
          <DeviceIcon type={session.deviceType} size={17} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-[13px] font-bold text-txt-1">{resolveDeviceLabel(session.device, t)}</span>
            <span className="shrink-0 border border-good/40 px-2 py-0.5 text-[11px] font-semibold text-good">{t("shared.sessionActive")}</span>
          </div>
          <p className="mt-1 text-[13px] text-txt-3">
            {t("shared.loginAs")} <span className="font-semibold text-txt-1">{user?.firstName} {user?.lastName}</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3">
        <SessionMetricCell
          label={t("shared.loginLabel")}
          footer={session.issuedAt.toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit" })}
        >
          {formatRelativeTime(session.issuedAt, t)}
        </SessionMetricCell>
        <SessionMetricCell
          label={t("shared.tokenExpiry")}
          footer={session.expiresAt.toLocaleDateString(dateLocale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
          expiring={isExpiringSoon}
        >
          {timeRemaining}
        </SessionMetricCell>
        <div className="px-3.5 py-2.5">
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-txt-4">{t("shared.roleLabel")}</div>
          <span className="text-[13px] font-semibold text-txt-2">
            {user?.role === "assistant" ? t("shared.roleAssistant") : t("shared.roleStudent")}
          </span>
        </div>
      </div>
    </div>
  );
}
