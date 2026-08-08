import { Hono } from "hono";
import type { INotificationBaseService } from "../../../Domain/services/notification/INotificationBaseService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import type { NotificationPreferenceRole } from "../../../Domain/models/Notification";
import {
  getNotificationSnoozeContract,
  getNotificationPreferencesContract,
  listNotificationsContract,
  markAllNotificationsReadContract,
  markOneNotificationReadContract,
  notificationContractManifest,
  sendNotificationContract,
  setNotificationSnoozeContract,
  updateNotificationPreferencesContract,
  unreadCountNotificationsContract,
} from "../../contracts/notification/notificationContracts";

/** Upper bound on a snooze, so a forgotten one cannot mute notifications for a whole year. */
const MAX_SNOOZE_DAYS = 30;

export function createNotificationRouter(notificationService: INotificationBaseService): Hono {
  const r = new Hono();
  const svc = notificationService;

  mountContractRouter(r, notificationContractManifest, {
    notificationList: async (c, parsed) => {
      const result = await svc.getAllPaged(c.get("user").sub, { page: parsed.query.page, limit: parsed.query.limit });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listNotificationsContract, 200, result.value);
    },

    notificationUnreadCount: async (c) => {
      const result = await svc.getUnreadCount(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, unreadCountNotificationsContract, 200, { count: result.value });
    },

    notificationMarkAllRead: async (c) => {
      const result = await svc.markAllRead(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, markAllNotificationsReadContract, 200, { message: "Sve notifikacije označene kao pročitane" });
    },

    notificationGetSnooze: async (c) => {
      const result = await svc.getSnooze(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getNotificationSnoozeContract, 200, {
        snoozedUntil: result.value.snoozedUntil?.toISOString() ?? null,
      });
    },

    notificationSetSnooze: async (c, { body }) => {
      // Capped at 30 days: a forgotten snooze must not mute a student's notifications for a
      // whole academic year. A further-out request is clamped rather than rejected — the intent
      // ("mute me for a long while") is still honored.
      const requested = body.snoozedUntil ? new Date(body.snoozedUntil) : null;
      const maxUntil = new Date(Date.now() + MAX_SNOOZE_DAYS * 24 * 60 * 60 * 1000);
      const until = requested && requested > maxUntil ? maxUntil : requested;

      const result = await svc.setSnooze(c.get("user").sub, until);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, setNotificationSnoozeContract, 200, {
        snoozedUntil: result.value.snoozedUntil?.toISOString() ?? null,
      });
    },

    notificationGetPreferences: async (c) => {
      const role = c.get("user").role as NotificationPreferenceRole;
      const result = await svc.getPreferences(c.get("user").sub, role);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getNotificationPreferencesContract, 200, { preferences: result.value });
    },

    notificationUpdatePreferences: async (c, { body }) => {
      const role = c.get("user").role as NotificationPreferenceRole;
      const result = await svc.updatePreferences(c.get("user").sub, role, body.preferences);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, updateNotificationPreferencesContract, 200, { preferences: result.value });
    },

    notificationMarkOneRead: async (c, parsed) => {
      const result = await svc.markOneRead(parsed.params.id, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, markOneNotificationReadContract, 200, { message: "Notifikacija pročitana" });
    },

    notificationSend: async (c, parsed) => {
      const result = await svc.send(c.get("user").sub, {
        subjectId: parsed.body.subjectId,
        message: parsed.body.message,
        targetStudentId: parsed.body.targetStudentId,
        category: parsed.body.category,
        target: parsed.body.target,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, sendNotificationContract, 200, { sent: result.value.sent });
    },
  });

  return r;
}
