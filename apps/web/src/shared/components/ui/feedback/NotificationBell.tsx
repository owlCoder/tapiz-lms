import { useNamespace } from '../../../../i18n/useNamespace';
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useNotifications } from "../../../../features/dashboard/hooks/useNotifications";
import { Bell, CheckCircle, X } from "../../icons";

function formatTime(iso: string) {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (diff < 1) return "Upravo";
  if (diff < 60) return `Pre ${diff} min`;
  const h = Math.floor(diff / 60);
  if (h < 24) return `Pre ${h}h`;
  return new Date(iso).toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit" });
}

export function NotificationBell({ className = "" }: { className?: string }) {
  const { t } = useNamespace('notifications');
  const { notifications, unreadCount, markAllRead, markOneRead } = useNotifications();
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
        title={t("notifications.bell.title")}
        className={`relative flex items-center justify-center transition-colors ${className}`}
        style={{ color: open ? "var(--color-primary-300)" : "var(--color-txt-3)" }}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span
            className="absolute font-mono font-bold flex items-center justify-center leading-none"
            style={{
              top: -5,
              right: -6,
              minWidth: 14,
              height: 14,
              fontSize: 9,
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
          className="fixed z-300 flex flex-col overflow-hidden"
          style={{
            ...panelStyle,
            background: "var(--color-ink-200)",
            border: "1px solid var(--color-border-hi)",
            borderTop: "2px solid var(--color-primary-300)",
            maxHeight: "min(400px, 60vh)",
            animation: "var(--animate-scale-in)",
          }}
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-4 py-3 shrink-0"
            style={{ borderBottom: "1px solid var(--color-border)" }}
          >
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
                {t("notifications.bell.title")}
              </span>
              {unreadCount > 0 && (
                <span
                  className="text-[10px] font-mono font-bold px-1.5 py-0.5"
                  style={{
                    background: "rgba(255,165,0,0.12)",
                    border: "1px solid rgba(255,165,0,0.3)",
                    color: "var(--color-warn)",
                  }}
                >
                  {unreadCount} {t("notifications.bell.new")}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={() => markAllRead()}
                  className="text-[11px] font-medium transition-colors"
                  style={{ color: "var(--color-primary-300)" }}
                >
                  {t("notifications.bell.markAll")}
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                className="flex items-center justify-center w-6 h-6 transition-colors"
                style={{ color: "var(--color-txt-4)" }}
              >
                <X size={13} />
              </button>
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="py-10 flex flex-col items-center gap-2">
                <CheckCircle size={28} style={{ color: "var(--color-txt-4)", opacity: 0.4 }} />
                <p className="text-xs" style={{ color: "var(--color-txt-4)" }}>
                  {t("notifications.bell.empty")}
                </p>
              </div>
            ) : (
              notifications.map(n => (
                <div
                  key={n.id}
                  onClick={() => !n.isRead && markOneRead(n.id)}
                  className="flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors"
                  style={{
                    background: !n.isRead ? "rgba(94,231,255,0.03)" : "transparent",
                    borderBottom: "1px solid var(--color-border)",
                  }}
                >
                  <span
                    className="mt-1.5 shrink-0 rounded-full"
                    style={{
                      width: 6,
                      height: 6,
                      background: dotColor(n.type, n.isRead),
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <p
                      className="text-xs leading-snug"
                      style={{ color: n.isRead ? "var(--color-txt-4)" : "var(--color-txt-1)" }}
                    >
                      {n.message}
                    </p>
                    {n.subject && (
                      <p className="text-[10px] font-mono mt-0.5" style={{ color: "var(--color-txt-4)" }}>
                        {n.subject.name}
                      </p>
                    )}
                    <p className="text-[10px] mt-1" style={{ color: "var(--color-txt-4)" }}>
                      {formatTime(n.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
