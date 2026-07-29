import { useNamespace } from '../../../../i18n/useNamespace';
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Bell, CheckCircle, X } from "@tapizlabs/ui";
import { useNotifications } from "../../../../features/dashboard/hooks/useNotifications";
import { dateLocale, timeAgo } from "../../../../utils/date";

/** Offered snooze durations, in hours. 8h covers a lecture day, 24h a full exam day. */
const SNOOZE_PRESET_HOURS = [1, 8, 24];

export function NotificationBell({ className = "" }: { className?: string }) {
  const { t } = useNamespace('notifications');
  const { notifications, unreadCount, snoozedUntil, setSnooze, markAllRead, markOneRead } = useNotifications();
  const locale = dateLocale();
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [btnRect, setBtnRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!open) return;
    if (btnRef.current) setBtnRect(btnRef.current.getBoundingClientRect());
    const handler = (e: MouseEvent) => {
      if (
        btnRef.current && !btnRef.current.contains(e.target as Node) &&
        panelRef.current && !panelRef.current.contains(e.target as Node)
      ) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const dotColor = (type: string, read: boolean) => {
    if (read) return "var(--color-border-hi)";
    if (type === "THRESHOLD_EXCEEDED") return "var(--color-warn)";
    if (type === "INFO") return "var(--color-primary-300)";
    return "var(--color-warn)";
  };

  const panelStyle = (() => {
    if (!btnRect) return {};
    const w = Math.min(320, window.innerWidth - 16);
    const gap = 6;

    // Horizontal: right-align panel to button, clamp inside viewport
    const left = Math.max(8, Math.min(btnRect.right - w, window.innerWidth - w - 8));

    // Vertical: open below if button is in top half, otherwise open above
    const btnMidY = (btnRect.top + btnRect.bottom) / 2;
    if (btnMidY < window.innerHeight / 2) {
      // button near top → open downward
      return { top: btnRect.bottom + gap, left, width: w };
    } else {
      // button near bottom → open upward
      return { bottom: window.innerHeight - btnRect.top + gap, left, width: w };
    }
  })();

  return (
    <>
      <button
        ref={btnRef}
        onClick={() => setOpen(v => !v)}
        title={t("bell.title")}
        className={`relative flex items-center justify-center transition-colors ${className}`}
        style={{ color: open ? "var(--color-primary-300)" : "var(--color-txt-3)" }}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span
            className="absolute font-bold flex items-center justify-center leading-none"
            style={{
              top: -5,
              right: -6,
              minWidth: 14,
              height: 14,
              // rem, not px: a px literal ignores the accessibility font-scale setting, which
              // works by changing the root font size. The badge box stays fixed because it is
              // pinned to the bell icon, but the count inside it scales with everything else.
              fontSize: "0.5625rem",
              paddingInline: 3,
              borderRadius: 99,
              background: "var(--color-warn)",
              color: "black",
            }}
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && btnRect && createPortal(
        <div
          ref={panelRef}
          className="fixed z-300 flex flex-col overflow-hidden rounded-lg border border-border-hi bg-ink-200 shadow-[0_16px_48px_-8px_rgba(0,0,0,0.45)]"
          style={{
            ...panelStyle,
            maxHeight: "min(400px, 60vh)",
            animation: "var(--animate-scale-in)",
          }}
        >
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-txt-1">
                {t("bell.title")}
              </span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-warn/12 border border-warn/30 px-1.5 py-0.5 text-2xs font-bold text-warn">
                  {unreadCount} {t("bell.new")}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={() => markAllRead()}
                  className="text-2xs font-medium text-primary-300 transition-colors"
                >
                  {t("bell.markAll")}
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                className="flex h-6 w-6 items-center justify-center text-txt-4 transition-colors"
              >
                <X size={13} />
              </button>
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-10">
                <CheckCircle size={28} className="text-txt-4 opacity-40" />
                <p className="text-xs text-txt-4">
                  {t("bell.empty")}
                </p>
              </div>
            ) : (
              notifications.map(n => (
                <div
                  key={n.id}
                  onClick={() => !n.isRead && markOneRead(n.id)}
                  className={`flex cursor-pointer items-start gap-3 border-b border-border px-4 py-3 transition-colors ${
                    !n.isRead ? "bg-primary-300/3" : ""
                  }`}
                >
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ background: dotColor(n.type, n.isRead) }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className={`text-xs leading-snug ${n.isRead ? "text-txt-4" : "text-txt-1"}`}>
                      {n.message}
                    </p>
                    {n.subject && (
                      <p className="mt-0.5 text-2xs text-txt-4">
                        {n.subject.name}
                      </p>
                    )}
                    <p className="mt-1 text-3xs text-txt-4">
                      {timeAgo(n.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Snooze: mutes the badge only — notifications keep arriving and stay in this list. */}
          <div className="shrink-0 border-t border-border px-4 py-2.5">
            {snoozedUntil ? (
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate text-2xs text-txt-4">
                  {t("bell.snoozedUntil", { date: new Date(snoozedUntil).toLocaleString(locale) })}
                </span>
                <button
                  onClick={() => setSnooze(null)}
                  className="shrink-0 text-2xs font-medium text-primary-300 transition-colors"
                >
                  {t("bell.snoozeOff")}
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="text-2xs text-txt-4">{t("bell.snoozeLabel")}</span>
                <div className="flex shrink-0 items-center gap-2">
                  {SNOOZE_PRESET_HOURS.map((hours) => (
                    <button
                      key={hours}
                      onClick={() => setSnooze(hours)}
                      className="text-2xs font-medium text-primary-300 transition-colors"
                    >
                      {t("bell.snoozeHours", { count: hours })}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
