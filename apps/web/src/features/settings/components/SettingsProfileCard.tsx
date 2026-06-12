// Card showing avatar, display name, role, email, and account dates.
import { useNamespace } from "../../../i18n/useNamespace";
import { formatDateTime } from "../../../utils/date";
import { ProfileCardProps } from "../../../types/SettingsDialog";
import { Mail, Clock, Calendar, Copy, Check, User } from "@tapizlabs/ui";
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
    <article className="border border-border border-t-2 border-t-primary-300 bg-ink-200 p-4">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center border border-primary-300 bg-(--color-icon-bg) text-primary-300">
          <User size={17} />
        </span>
        <div className="min-w-0">
          <h3 className="font-display text-sm font-bold text-txt-1">{t("profileCard.account")}</h3>
          <p className="mt-0.5 text-xs text-txt-3">{t("profileCard.accountSubtitle", "Osnovni podaci i pristup nalogu.")}</p>
        </div>
      </div>
      <div className="flex items-start gap-3 border border-border bg-ink-100 p-3">
        <div
          className="grid size-14 shrink-0 place-items-center border border-primary-300 bg-(--color-icon-bg) font-display text-base font-bold text-primary-300"
          style={{
            fontFamily: "var(--font-display)",
          }}
        >
          {initials}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="truncate font-display text-base font-bold text-txt-1">{displayName}</div>
              <div className="mt-1.5 flex min-w-0 items-center gap-2">
                <Mail size={13} className="shrink-0 text-primary-300" />
                <span className="truncate font-mono text-[11px] text-txt-3" title={displayEmail}>
                  {displayEmail}
                </span>
                <button
                  onClick={copyEmail}
                  className="relative shrink-0 border-0 bg-transparent p-1 text-txt-4 transition-colors hover:text-primary-300"
                  aria-label={t("profileCard.copyEmail")}
                >
                  {copied ? <Check size={13} className="text-signal-400" /> : <Copy size={13} />}
                  {copied && (
                    <span className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap border border-border-hi bg-ink-400 px-2 py-1 font-mono text-[9px] text-txt-2">
                      {t("profileCard.copied")}
                    </span>
                  )}
                </button>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center border border-primary-300/60 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.15em] text-primary-300">
              {roleLabel}
            </span>
          </div>

          <div
            className="mt-3 grid gap-2 border-t border-border pt-3 text-xs sm:grid-cols-2"
          >
            {(isAssistant || showDates) && lastLoginAt !== undefined && (
              <div className="border border-border bg-ink-200 px-3 py-2">
                <div className="flex items-center gap-1.5 font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-txt-4">
                  <Clock size={11} className="text-warn" />
                  {t("profileCard.lastLogin")}
                </div>
                <time className="mt-1 block truncate font-semibold text-txt-1">
                  {formatDateTime(lastLoginAt)}
                </time>
              </div>
            )}
            {createdAt && (
              <div className="border border-border bg-ink-200 px-3 py-2">
                <div className="flex items-center gap-1.5 font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-txt-4">
                  <Calendar size={11} className="text-primary-300" />
                  {t("profileCard.created")}
                </div>
                <time className="mt-1 block truncate font-semibold text-txt-1">
                  {formatDateTime(createdAt)}
                </time>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
