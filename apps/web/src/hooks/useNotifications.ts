import { useQueryClient } from "@tanstack/react-query";
import {
  useNotifications as useNotificationsQuery,
  useUnreadCount,
  qk,
} from "./useQueries";
import { notificationService } from "../services/notificationService";
import { AppNotification } from "../models/notifications/AppNotification";
import { useAuth } from "./useAuth";

/**
 * Drop-in replacement for the old manual-polling useNotifications hook.
 * Passes isStudent flag so queries are completely disabled for assistants —
 * no network calls, no polling, no cache entries created.
 */
export function useNotifications() {
  const { user } = useAuth();
  const isStudent = user?.role === "student";
  const qc = useQueryClient();

  const { data: notifications = [], isLoading: loading } = useNotificationsQuery(isStudent);
  const { data: unreadCount = 0 }                        = useUnreadCount(isStudent);

  const markAllRead = async () => {
    try {
      await notificationService.markAllRead();
      qc.setQueryData<AppNotification[]>(qk.notifications(), (prev) =>
        prev?.map((n) => ({ ...n, isRead: true })),
      );
      qc.setQueryData(qk.notifUnread(), 0);
    } catch { /* noop */ }
  };

  const markOneRead = async (id: number) => {
    try {
      await notificationService.markOneRead(id);
      qc.setQueryData<AppNotification[]>(qk.notifications(), (prev) =>
        prev?.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      );
      qc.setQueryData<number>(qk.notifUnread(), (prev) =>
        Math.max(0, (prev ?? 0) - 1),
      );
    } catch { /* noop */ }
  };

  return {
    notifications,
    unreadCount,
    loading,
    markAllRead,
    markOneRead,
    reload: () => qc.invalidateQueries({ queryKey: qk.notifications() }),
  };
}
