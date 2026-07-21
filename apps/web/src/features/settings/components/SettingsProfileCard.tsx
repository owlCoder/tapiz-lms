// Card showing avatar, display name, role, email, and account dates.
import { useNamespace } from "../../../i18n/useNamespace";
import { formatDateTime } from "../../../utils/date";
import { ProfileCardProps } from "../../../types/SettingsDialog";
import { Mail, Clock, Calendar, Copy, Check, StatusBadge } from "@tapizlabs/ui";
import { useState } from "react";

export function ProfileCard({
  initials,
  displayName,
  roleLabel,
  displayEmail,
  lastLoginAt,
  createdAt,
  isAssistant,
  showDates,
}: ProfileCardProps) {
  const { t } = useNamespace("dashboard");
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    await navigator.clipboard.writeText(displayEmail);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <article className="relative overflow-hidden rounded-2xl border border-border/55 bg-ink-200/72 p-4 shadow-[0_16px_40px_rgba(0,0,0,0.06)] sm:p-5">
      <div aria-hidden className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-primary-300/6 blur-3xl" />
      <div className="kicker mb-4">{t("profileCard.account")}</div>
      <div className="relative flex items-start gap-4">
        <div className="grid size-14 shrink-0 place-items-center rounded-2xl border border-primary-300/25 bg-primary-300/10 text-base font-bold text-primary-300 shadow-[inset_0_0_20px_rgba(77,166,255,0.04)]">
          {initials}
        </div>

        <div className="min-w-0 flex-1">
          <div className="font-display text-base font-bold text-txt-1">
            {displayName}
          </div>

          <div className="mt-1.5">
            <StatusBadge variant="active" label={roleLabel} />
          </div>

          <div className="mt-3 flex items-center gap-2 rounded-xl border border-border/50 bg-ink-100/50 px-3 py-2">
            <Mail size={13} className="shrink-0 text-primary-300" />
            <span
              className="min-w-0 truncate text-[13px] text-txt-2"
              title={displayEmail}
            >
              {displayEmail}
            </span>
            <button
              onClick={copyEmail}
              className="relative ml-auto grid size-7 shrink-0 cursor-pointer place-items-center rounded-lg border border-transparent bg-transparent text-txt-4 transition-colors hover:border-border hover:bg-ink-300 hover:text-primary-300"
              aria-label={t("profileCard.copyEmail")}
            >
              {copied ? <Check size={13} className="text-good" /> : <Copy size={13} />}
              {copied && (
                <span className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md border border-border-hi bg-ink-400 px-2 py-0.5 text-[11px] text-txt-2">
                  {t("profileCard.copied")}
                </span>
              )}
            </button>
          </div>

          <div className="mt-3 grid gap-2">
            {(isAssistant || showDates) && lastLoginAt !== undefined && (
              <div className="flex items-center gap-2 rounded-xl border border-border/45 bg-ink-100/35 px-3 py-2 text-xs text-txt-3">
                <Clock size={11} className="shrink-0 text-txt-4" />
                {t("profileCard.lastLogin")}{" "}
                <time className="font-medium text-txt-1">{formatDateTime(lastLoginAt)}</time>
              </div>
            )}
            {createdAt && (
              <div className="flex items-center gap-2 rounded-xl border border-border/45 bg-ink-100/35 px-3 py-2 text-xs text-txt-3">
                <Calendar size={11} className="shrink-0 text-txt-4" />
                {t("profileCard.created")}{" "}
                <time className="font-medium text-txt-1">{formatDateTime(createdAt)}</time>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
