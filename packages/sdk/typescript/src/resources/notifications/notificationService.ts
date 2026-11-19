// API calls for notification listing and unread count.
import { notificationsApi } from "../../client/notificationsApi";
import type {
  NotificationPreference, SendNotificationPayload,
} from "../../contracts";

/**
 * Delegates to the generated `NotificationsApi` client (`client/<name>Api.ts`), wired onto
 * the same `apiClient` singleton as `auth`/`institution`/`news` — this domain is on the
 * RouteContract pilot, see `apps/api/MIGRATIONPLAN.md`. Methods return the raw `AxiosResponse`
 * promise (not unwrapped) because existing `apps/web` consumers call `.then(r => r.data)`
 * themselves; public method names/signatures are unchanged so those consumers need no changes.
 */
export const notificationService = {
  getAll: (page = 1, limit = 50) => notificationsApi.notificationList(page, limit),
  getUnreadCount: () => notificationsApi.notificationUnreadCount(),
  markAllRead: () => notificationsApi.notificationMarkAllRead(),
  markOneRead: (id: number) => notificationsApi.notificationMarkOneRead(id),
  send: (subjectId: number, message: string, targetStudentId?: number, options?: Omit<SendNotificationPayload, "subjectId" | "message" | "targetStudentId">) =>
    notificationsApi.notificationSend({
      subjectId,
      message,
      targetStudentId,
      // The generated contract requires category. Older callers omit it, so retain the legacy
      // GENERAL behavior rather than making every pre-existing call-site opt in explicitly.
      category: options?.category ?? "GENERAL",
      target: options?.target,
    }),

  /** Current snooze (#86); `snoozedUntil` is null once the deadline has passed. */
  getSnooze: () => notificationsApi.notificationGetSnooze(),
  /**
   * Mutes the unread badge until `snoozedUntil` (ISO), or clears it with `null`. Notifications
   * keep arriving and stay listed — only the count is muted. The API clamps to 30 days.
   */
  setSnooze: (snoozedUntil: string | null) =>
    notificationsApi.notificationSetSnooze({ snoozedUntil }),

  getPreferences: () => notificationsApi.notificationGetPreferences(),
  updatePreferences: (preferences: NotificationPreference[]) =>
    notificationsApi.notificationUpdatePreferences({ preferences }),
};
