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
  /** Resolved by the caller, which already covers all four roles. */
  roleLabel: string;
  t: TranslationFn;
};

export function CurrentSessionCard({ session, timeRemaining, user, roleLabel, t }: CurrentSessionCardProps) {
  if (!session) {
    return (
      <div className="rounded-2xl border border-dashed border-border-hi bg-ink-000/30 py-10 text-center text-sm text-txt-3">
        {t("shared.sessionUnavailable")}
      </div>
    );
  }

  const isExpiringSoon = timeRemaining === t("shared.timeExpired") || timeRemaining === t("shared.timeExpiringSoon");

  return (
    <section className="overflow-hidden rounded-2xl border border-border-hi bg-ink-000/40">
      <div className="flex items-start gap-3.5 border-b border-border/70 px-4 py-4 sm:px-5">
        <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-300/10 text-primary-300">
          <DeviceIcon type={session.deviceType} size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-sm font-semibold text-txt-1">{resolveDeviceLabel(session.device, t)}</span>
            <span className="shrink-0 rounded-full border border-good/40 bg-good/10 px-2 py-0.5 text-2xs font-semibold text-good">{t("shared.sessionActive")}</span>
          </div>
          <p className="mt-1 text-xs-plus text-txt-2">
            {t("shared.loginAs")} <span className="font-semibold text-txt-1">{user?.firstName} {user?.lastName}</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 divide-y divide-border/70 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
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
        <div className="px-4 py-4 sm:px-5">
          <div className="mb-1 text-2xs font-semibold text-txt-4">{t("shared.roleLabel")}</div>
          <span className="text-xs-plus font-semibold text-txt-2">{roleLabel}</span>
        </div>
      </div>
    </section>
  );
}
