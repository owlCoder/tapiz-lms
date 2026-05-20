// Card showing avatar, display name, role, email, and account dates.
import { useNamespace } from "../../../i18n/useNamespace";
import { formatDateTime } from "../../../utils/date";
import { ProfileCardProps } from "../../../types/SettingsDialog";
import { Mail, Clock, Calendar, Copy, Check } from "../../../shared/components/icons";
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
    <article
      style={{
        background: "var(--color-ink-200)",
        border: "1px solid var(--color-border)",
        padding: 16,
      }}
    >
      <div className="kicker mb-3" style={{ color: "var(--color-txt-4)" }}>
        {t("profileCard.account")}
      </div>
      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div
          className="shrink-0 size-12 flex items-center justify-center"
          style={{
            background: "var(--color-primary-700)",
            fontFamily: "var(--font-mono)",
            fontSize: 14,
            fontWeight: 700,
            color: "var(--color-ink-000)",
          }}
        >
          {initials}
        </div>

        {/* Info */}
        <div className="min-w-0 flex-1">
          <div
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 14,
              fontWeight: 700,
              color: "var(--color-txt-1)",
            }}
          >
            {displayName}
          </div>

          <div className="mt-1">
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 9,
                fontWeight: 600,
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                color: "var(--color-primary-300)",
                background: "var(--color-icon-bg)",
                border: "1px solid var(--color-border-hi)",
                padding: "2px 8px",
              }}
            >
              {roleLabel}
            </span>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <Mail size={13} style={{ color: "var(--color-primary-300)", flexShrink: 0 }} />
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 11,
                color: "var(--color-txt-2)",
                minWidth: 0,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
              title={displayEmail}
            >
              {displayEmail}
            </span>
            <button
              onClick={copyEmail}
              className="relative ml-auto shrink-0"
              style={{
                padding: 4,
                color: "var(--color-txt-4)",
                background: "transparent",
                border: "none",
                cursor: "pointer",
              }}
              onMouseEnter={e => (e.currentTarget.style.color = "var(--color-primary-300)")}
              onMouseLeave={e => (e.currentTarget.style.color = "var(--color-txt-4)")}
              aria-label={t("profileCard.copyEmail")}
            >
              {copied ? <Check size={13} style={{ color: "var(--color-signal-400)" }} /> : <Copy size={13} />}
              {copied && (
                <span
                  className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap"
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: 9,
                    background: "var(--color-ink-400)",
                    border: "1px solid var(--color-border-hi)",
                    color: "var(--color-txt-2)",
                    padding: "3px 8px",
                  }}
                >
                  {t("profileCard.copied")}
                </span>
              )}
            </button>
          </div>

          <div
            className="mt-3 space-y-1.5 pt-2.5"
            style={{ borderTop: "1px solid var(--color-border)" }}
          >
            {(isAssistant || showDates) && lastLoginAt !== undefined && (
              <div className="flex items-center gap-2" style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-3)" }}>
                <Clock size={11} style={{ color: "var(--color-warn)", flexShrink: 0 }} />
                {t("profileCard.lastLogin")}{" "}
                <time style={{ color: "var(--color-txt-1)" }}>
                  {formatDateTime(lastLoginAt)}
                </time>
              </div>
            )}
            {createdAt && (
              <div className="flex items-center gap-2" style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--color-txt-3)" }}>
                <Calendar size={11} style={{ color: "var(--color-primary-300)", flexShrink: 0 }} />
                {t("profileCard.created")}{" "}
                <time style={{ color: "var(--color-txt-1)" }}>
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
