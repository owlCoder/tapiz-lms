import { Hono } from "hono";
import type { INotificationBaseService } from "../../../Domain/services/notification/INotificationBaseService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  listNotificationsContract,
  markAllNotificationsReadContract,
  markOneNotificationReadContract,
  notificationContractManifest,
  sendNotificationContract,
  unreadCountNotificationsContract,
} from "../../contracts/notification/notificationContracts";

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
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, sendNotificationContract, 200, { sent: result.value.sent });
    },
  });

  return r;
}
