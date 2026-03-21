import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useNotifications } from "../../hooks/useNotifications";

function BellIcon({ hasUnread }: { hasUnread: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={hasUnread ? "2.2" : "1.75"} strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

export function NotificationBell() {
  const { notifications, unreadCount, markAllRead, markOneRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (
        btnRef.current && !btnRef.current.contains(e.target as Node) &&
        panelRef.current && !panelRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const handleOpen = () => {
    setOpen((v) => !v);
  };

  const handleMarkAll = async () => {
    await markAllRead();
  };

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return "Upravo";
    if (diffMin < 60) return `Pre ${diffMin} min`;
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return `Pre ${diffH}h`;
    return d.toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit" });
  };

  // Calculate button position for dropdown
  const [btnRect, setBtnRect] = useState<DOMRect | null>(null);
  useEffect(() => {
    if (open && btnRef.current) {
      setBtnRect(btnRef.current.getBoundingClientRect());
    }
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        onClick={handleOpen}
        title="Notifikacije"
        className={`relative flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded-lg transition-all duration-150 active:scale-95 ${
          open
            ? "text-primary-700 bg-primary-50"
            : "text-gray-500 hover:text-primary-700 hover:bg-primary-50"
        }`}
      >
        <BellIcon hasUnread={unreadCount > 0} />
        {unreadCount > 0 && (
          <span
            className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-0.5"
            style={{ animation: "var(--animate-scale-in)" }}
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && btnRect && createPortal(
        <div
          ref={panelRef}
          className="fixed z-50 bg-white border border-gray-200 rounded-2xl shadow-xl overflow-hidden"
          style={(() => {
            const panelWidth = Math.min(360, window.innerWidth - 16);
            // Try to align right edge of panel with right edge of button
            let left = btnRect.right - panelWidth;
            // Clamp so panel never goes off left or right edge
            left = Math.max(8, Math.min(left, window.innerWidth - panelWidth - 8));
            return {
              top: btnRect.bottom + 8,
              left,
              width: panelWidth,
            };
          })()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-gray-900">Notifikacije</span>
              {unreadCount > 0 && (
                <span className="text-xs bg-red-100 text-red-600 font-semibold px-2 py-0.5 rounded-full">
                  {unreadCount} novo
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAll}
                className="text-xs text-primary-600 hover:text-primary-800 font-medium transition-colors"
              >
                Označi sve kao pročitano
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-gray-50">
            {notifications.length === 0 ? (
              <div className="py-10 text-center text-gray-400 text-sm">
                <svg className="mx-auto mb-2 opacity-40" width="28" height="28" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="1.5">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                Nema notifikacija
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => !n.isRead && markOneRead(n.id)}
                  className={`px-4 py-3 cursor-pointer transition-colors hover:bg-gray-50 ${
                    !n.isRead ? "bg-amber-50/60" : ""
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className={`mt-0.5 shrink-0 w-2 h-2 rounded-full ${
                      !n.isRead
                        ? n.type === "THRESHOLD_EXCEEDED" ? "bg-red-500" : "bg-amber-500"
                        : "bg-gray-200"
                    }`} />
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm leading-snug ${!n.isRead ? "text-gray-900" : "text-gray-500"}`}>
                        {n.message}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">{formatTime(n.createdAt)}</p>
                    </div>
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
