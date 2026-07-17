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
    <article className="rounded-xl border border-border bg-ink-200 p-4">
      <div className="kicker mb-3">{t("profileCard.account")}</div>
      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div className="shrink-0 size-12 flex items-center justify-center rounded-lg border border-primary-300/25 bg-tint-lavender text-sm font-bold text-primary-300">
          {initials}
        </div>

        {/* Info */}
        <div className="min-w-0 flex-1">
          <div className="font-display text-sm font-bold text-txt-1">
            {displayName}
          </div>

          <div className="mt-1.5">
            <StatusBadge variant="active" label={roleLabel} />
          </div>

          <div className="mt-2 flex items-center gap-2">
            <Mail size={13} className="shrink-0 text-primary-300" />
            <span
              className="min-w-0 truncate text-[12px] text-txt-2"
              title={displayEmail}
            >
              {displayEmail}
            </span>
            <button
              onClick={copyEmail}
              className="relative ml-auto shrink-0 cursor-pointer border-none bg-transparent p-1 text-txt-4 hover:text-primary-300 transition-colors"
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

          <div className="mt-3 space-y-1.5 border-t border-border pt-2.5">
            {(isAssistant || showDates) && lastLoginAt !== undefined && (
              <div className="flex items-center gap-2 text-[12px] text-txt-3">
                <Clock size={11} className="shrink-0 text-txt-4" />
                {t("profileCard.lastLogin")}{" "}
                <time className="font-medium text-txt-1">{formatDateTime(lastLoginAt)}</time>
              </div>
            )}
            {createdAt && (
              <div className="flex items-center gap-2 text-[12px] text-txt-3">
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
