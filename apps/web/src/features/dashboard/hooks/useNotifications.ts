// Hook for polling notification data and marking items read.
import { useQueryClient } from "@tanstack/react-query";
import {
  useNotifications as useNotificationsQuery,
  useUnreadCount,
  NOTIF_PAGE,
  NOTIF_LIMIT,
} from "./useNotificationQueries";
import { qk } from "../../../shared/queryKeys";
import { notificationService } from "@tapizlabs/sdk/notifications";
import { AppNotification } from "../../../models/notifications/AppNotification";
import { useAuth } from "../../auth/hooks/useAuth";
import { useToast } from "../../../shared/hooks/useToast";
import { useNamespace } from "../../../i18n/useNamespace";
import type { PageResult } from "../../../types/pagination";

export function useNotifications() {
  const { user } = useAuth();
  const isStudent = user?.role === "student";
  const qc = useQueryClient();
  const { showToast } = useToast();
  const { t } = useNamespace("notifications");

  const { data: pageResult, isLoading: loading } = useNotificationsQuery(isStudent);
  const notifications: AppNotification[] = pageResult?.data ?? [];
  const { data: unreadCount = 0 }                        = useUnreadCount(isStudent);

  const markAllRead = async () => {
    try {
      await notificationService.markAllRead();
      qc.setQueryData<PageResult<AppNotification>>(
        [...qk.notifications(), NOTIF_PAGE, NOTIF_LIMIT],
        (prev) => prev ? { ...prev, data: prev.data.map((n) => ({ ...n, isRead: true })) } : prev,
      );
      qc.setQueryData(qk.notifUnread(), 0);
    } catch {
      showToast(t("bell.markReadError"), false);
    }
  };

  const markOneRead = async (id: number) => {
    try {
      await notificationService.markOneRead(id);
      qc.setQueryData<PageResult<AppNotification>>(
        [...qk.notifications(), NOTIF_PAGE, NOTIF_LIMIT],
        (prev) => prev ? { ...prev, data: prev.data.map((n) => (n.id === id ? { ...n, isRead: true } : n)) } : prev,
      );
      qc.setQueryData<number>(qk.notifUnread(), (prev) =>
        Math.max(0, (prev ?? 0) - 1),
      );
    } catch {
      showToast(t("bell.markReadError"), false);
    }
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
