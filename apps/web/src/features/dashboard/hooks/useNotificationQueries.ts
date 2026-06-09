// React Query hooks for notifications and unread count.
import { useQuery } from "@tanstack/react-query";
import { notificationService } from "@tapizlabs/sdk/resources/notifications/notificationService";
import { qk } from "../../../shared/queryKeys";

export const NOTIF_PAGE = 1;
export const NOTIF_LIMIT = 50;

export function useNotifications(isStudent = false, page = NOTIF_PAGE, limit = NOTIF_LIMIT) {
  return useQuery({
    queryKey: [...qk.notifications(), page, limit],
    queryFn: () => notificationService.getAll(page, limit).then((r) => r.data),
    enabled: isStudent,
    staleTime: 30 * 1000,
    refetchInterval: isStudent ? 120 * 1000 : false,
  });
}

export function useUnreadCount(isStudent = false) {
  return useQuery({
    queryKey: qk.notifUnread(),
    queryFn: () => notificationService.getUnreadCount().then((r) => r.data.count),
    enabled: isStudent,
    staleTime: 30 * 1000,
    refetchInterval: isStudent ? 120 * 1000 : false,
  });
}
