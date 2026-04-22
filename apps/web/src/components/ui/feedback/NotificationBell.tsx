// Bell icon with unread-count badge; opens a dropdown of student notifications.
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useNotifications } from "../../../hooks/useNotifications";
import { Bell, CheckCircle, X } from "../../icons";

function BellIcon() {
  return <Bell size={18} />;
}

interface NotificationBellProps {
  className?: string;
}

export function NotificationBell({ className = "" }: NotificationBellProps) {
  const { notifications, unreadCount, markAllRead, markOneRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (
        btnRef.current &&
        !btnRef.current.contains(e.target as Node) &&
        panelRef.current &&
        !panelRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const handleOpen = () => setOpen((v) => !v);
  const handleMarkAll = async () => await markAllRead();
  const handleClose = () => setOpen(false);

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

  const [btnRect, setBtnRect] = useState<DOMRect | null>(null);
  useEffect(() => {
    if (open && btnRef.current) setBtnRect(btnRef.current.getBoundingClientRect());
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        onClick={handleOpen}
        title="Notifikacije"
        className={`relative flex items-center justify-center text-sm font-medium rounded-lg transition-all duration-150 active:scale-95 focus:outline-none focus:ring-2 focus:ring-primary-300 ${
          open ? "text-primary-700 bg-primary-50" : "text-gray-500 hover:text-primary-700 hover:bg-primary-50"
        } ${className}`}
        style={{ width: "2rem", height: "2rem" }}
      >
        <BellIcon />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-4.5 h-4.5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-0.5">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && btnRect &&
        createPortal(
          <div
            ref={panelRef}
            className="fixed z-50 bg-white border border-gray-200 rounded-2xl shadow-xl overflow-hidden"
            style={(() => {
              const panelWidth = Math.min(360, window.innerWidth - 16);
              let left = btnRect.right - panelWidth;
              left = Math.max(8, Math.min(left, window.innerWidth - panelWidth - 8));

              const gap = 4;
              const spaceBelow = window.innerHeight - btnRect.bottom - gap;
              const spaceAbove = btnRect.top - gap;
              const minSpace = 220;

              let top: number;
              if (spaceBelow >= minSpace) {
                top = btnRect.bottom + gap;
              } else if (spaceAbove >= minSpace) {
                top = btnRect.top - minSpace - gap;
              } else {
                top = btnRect.bottom + gap;
              }

              return { top, left, width: panelWidth };
            })()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-gray-900">Notifikacije</span>
                {unreadCount > 0 && (
                  <span className="text-xs bg-red-100 text-red-600 font-semibold px-2 py-0.5 rounded-full">
                    {unreadCount} novo
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAll}
                    className="text-xs text-primary-600 hover:text-primary-800 font-medium transition-colors"
                  >
                    Označi sve
                  </button>
                )}
                <button
                  onClick={handleClose}
                  className="p-1 text-gray-400 hover:text-gray-600 rounded-lg transition-colors"
                  aria-label="Zatvori"
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto" style={{ maxHeight: "min(220px, 40vh)" }}>
              {notifications.length === 0 ? (
                <div className="py-10 text-center text-sm">
                  <CheckCircle size={36} className="mx-auto text-primary-500 mb-2 opacity-40" />
                  Nemate novih obaveštenja
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => !n.isRead && markOneRead(n.id)}
                    className={`px-4 py-3 cursor-pointer transition-colors ${!n.isRead ? "bg-amber-50" : ""}`}
                  >
                    <div className="flex items-start gap-3">
                      <span className={`mt-0.5 shrink-0 w-2 h-2 rounded-full ${!n.isRead ? (n.type === "THRESHOLD_EXCEEDED" ? "bg-red-500" : "bg-amber-500") : "bg-gray-200"}`} />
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
          document.body
        )}
    </>
  );
}