import { useNamespace } from '../../../../i18n/useNamespace';
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCircle, WarningTriangle, X } from "@tapizlabs/ui";
import { useNotifications } from "../../../../features/dashboard/hooks/useNotifications";
import { dateLocale, timeAgo } from "../../../../utils/date";
import { notificationTargetPath } from "../../../../models/notifications/notificationTarget";

/** Offered snooze durations, in hours. 8h covers a lecture day, 24h a full exam day. */
const SNOOZE_PRESET_HOURS = [1, 8, 24];

export function NotificationBell({ className = "" }: { className?: string }) {
  const { t } = useNamespace('notifications');
  const [open, setOpen] = useState(false);
  const { notifications, unreadCount, snoozedUntil, setSnooze, markAllRead, markOneRead } = useNotifications(open);
  const locale = dateLocale();
  const navigate = useNavigate();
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

  const panelStyle = (() => {
    if (!btnRect) return {};
    // Phones get the whole width; wider screens a column under the bell.
    const w = window.innerWidth < 640 ? window.innerWidth - 16 : 340;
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

  const openTarget = (notification: typeof notifications[number]) => {
    const path = notificationTargetPath(notification);
    if (!path) return;
    navigate(path);
    setOpen(false);
  };

  return (
    <>
      <button
        ref={btnRef}
        onClick={() => setOpen(v => !v)}
        title={t("bell.title")}
        aria-label={unreadCount > 0 ? t("bell.unreadCount", { count: unreadCount }) : t("bell.title")}
        className={`relative flex items-center justify-center transition-colors ${className}`}
        style={{ color: open ? "var(--color-primary-300)" : "var(--color-txt-3)" }}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-(--tapiz-accent) px-1 text-3xs font-bold leading-none text-(--tapiz-on-accent) shadow-sm"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && btnRect && createPortal(
        <div
          ref={panelRef}
          className="fixed z-300 flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-ink-000 shadow-[0_20px_56px_-16px_rgba(0,0,0,0.45)]"
          style={{
            ...panelStyle,
            maxHeight: "min(460px, 70vh)",
            animation: "var(--animate-scale-in)",
          }}
        >
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-border/60 px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="tapiz-icon-tile grid size-9 shrink-0 place-items-center rounded-xl">
                <Bell size={17} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-txt-1">{t("bell.title")}</p>
                {unreadCount > 0 && <p className="mt-0.5 text-2xs text-txt-4">{unreadCount} {t("bell.new")}</p>}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => markAllRead()}
                  className="rounded-lg px-2.5 py-1.5 text-2xs font-semibold text-txt-2 transition-colors hover:bg-(--tapiz-bg-surface-muted)"
                >
                  {t("bell.markAll")}
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t("modal.close")}
                className="grid size-8 place-items-center rounded-lg text-txt-4 transition-colors hover:bg-ink-100 hover:text-txt-1"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center gap-3 px-4 py-12">
                <span className="grid size-11 place-items-center rounded-2xl bg-good/10 text-good">
                  <CheckCircle size={24} />
                </span>
                <p className="text-xs text-txt-4">
                  {t("bell.empty")}
                </p>
              </div>
            ) : (
              notifications.map(n => (
                <button
                  type="button"
                  key={n.id}
                  onClick={() => {
                    if (!n.isRead) void markOneRead(n.id);
                    openTarget(n);
                  }}
                  className={`group flex w-full items-start gap-3 border-b border-border/60 px-4 py-3.5 text-left transition-colors hover:bg-ink-100/65 ${
                    !n.isRead ? "bg-(--tapiz-selected-soft)" : ""
                  }`}
                >
                  <span
                    className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl ${
                      n.type === "THRESHOLD_EXCEEDED"
                        ? "bg-warn/10 text-warn"
                        : n.type === "ABSENCE_WARNING"
                          ? "bg-warning/10 text-warning"
                          : n.isRead ? "bg-ink-100 text-txt-4" : "bg-(--tapiz-bg-surface-muted) text-txt-2"
                    }`}
                  >
                    {n.type === "INFO" ? <Bell size={15} /> : <WarningTriangle size={15} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={`text-xs-plus leading-snug ${n.isRead ? "text-txt-3" : "font-medium text-txt-1"}`}>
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
                </button>
              ))
            )}
          </div>

          {/* Snooze: mutes the badge only — notifications keep arriving and stay in this list. */}
          <div className="shrink-0 border-t border-border/60 bg-ink-100/35 px-4 py-3">
            {snoozedUntil ? (
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate text-2xs text-txt-4">
                  {t("bell.snoozedUntil", { date: new Date(snoozedUntil).toLocaleString(locale) })}
                </span>
                <button
                  type="button"
                  onClick={() => setSnooze(null)}
                  className="shrink-0 rounded-lg px-2 py-1 text-2xs font-semibold text-txt-2 transition-colors hover:bg-(--tapiz-bg-surface-muted)"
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
                      type="button"
                      key={hours}
                      onClick={() => setSnooze(hours)}
                      className="rounded-lg border border-border/70 bg-ink-000 px-2 py-1 text-2xs font-semibold text-txt-3 transition-colors hover:border-border-hi hover:text-primary-300"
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
