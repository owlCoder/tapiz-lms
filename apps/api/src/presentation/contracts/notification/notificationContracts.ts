import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import {
  notificationIdParamSchema, notificationListQuerySchema, sendNotificationBodySchema,
  setNotificationSnoozeBodySchema, updateNotificationPreferencesBodySchema,
} from "../../schemas/notification/notificationSchemas";
import {
  notificationMessageResultSchema,
  notificationPageSchema,
  notificationSnoozeResultSchema,
  sendNotificationResultSchema,
  unreadCountResultSchema,
  notificationPreferencesResultSchema,
} from "./notificationResponses";

export const listNotificationsContract = defineContract({
  operationId: "notificationList",
  tags: ["notifications"],
  method: "get",
  path: "/",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { query: notificationListQuerySchema },
  responses: withErrors({
    200: { json: notificationPageSchema },
  }, [400, 401, 403, 500]),
});

export const unreadCountNotificationsContract = defineContract({
  operationId: "notificationUnreadCount",
  tags: ["notifications"],
  method: "get",
  path: "/unread-count",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({
    200: { json: unreadCountResultSchema },
  }, [401, 403, 500]),
});

export const markAllNotificationsReadContract = defineContract({
  operationId: "notificationMarkAllRead",
  tags: ["notifications"],
  method: "post",
  path: "/read-all",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({
    200: { json: notificationMessageResultSchema },
  }, [401, 403, 500]),
});

export const markOneNotificationReadContract = defineContract({
  operationId: "notificationMarkOneRead",
  tags: ["notifications"],
  method: "patch",
  path: "/:id/read",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: notificationIdParamSchema },
  responses: withErrors({
    200: { json: notificationMessageResultSchema },
  }, [400, 401, 403, 500]),
});

export const sendNotificationContract = defineContract({
  operationId: "notificationSend",
  tags: ["notifications"],
  method: "post",
  path: "/send",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["notifications"],
  clientTargets: ["typescript"],
  request: { body: sendNotificationBodySchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: sendNotificationResultSchema },
  }, [400, 401, 403, 500]),
});

export const getNotificationSnoozeContract = defineContract({
  operationId: "notificationGetSnooze",
  tags: ["notifications"],
  method: "get",
  path: "/snooze",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({
    200: { json: notificationSnoozeResultSchema },
  }, [401, 403, 500]),
});

export const setNotificationSnoozeContract = defineContract({
  operationId: "notificationSetSnooze",
  tags: ["notifications"],
  method: "put",
  path: "/snooze",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: setNotificationSnoozeBodySchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: notificationSnoozeResultSchema },
  }, [400, 401, 403, 500]),
});

export const getNotificationPreferencesContract = defineContract({
  operationId: "notificationGetPreferences",
  tags: ["notifications"],
  method: "get",
  path: "/preferences",
  security: { type: "bearer", roles: ["student", "assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({ 200: { json: notificationPreferencesResultSchema } }, [401, 403, 500]),
});

export const updateNotificationPreferencesContract = defineContract({
  operationId: "notificationUpdatePreferences",
  tags: ["notifications"],
  method: "put",
  path: "/preferences",
  security: { type: "bearer", roles: ["student", "assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: updateNotificationPreferencesBodySchema, contentType: "application/json" },
  responses: withErrors({ 200: { json: notificationPreferencesResultSchema } }, [400, 401, 403, 500]),
});

export const notificationContractManifest = defineContractRouter({
  prefix: "/notifications",
  routes: [
    listNotificationsContract,
    unreadCountNotificationsContract,
    markAllNotificationsReadContract,
    // Literal /snooze before the /:id param routes — mountContractRouter registers in manifest
    // order, so a later literal path would be shadowed and parse as id="snooze".
    getNotificationSnoozeContract,
    setNotificationSnoozeContract,
    getNotificationPreferencesContract,
    updateNotificationPreferencesContract,
    markOneNotificationReadContract,
    sendNotificationContract,
  ],
});
