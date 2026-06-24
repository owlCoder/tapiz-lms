import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { notificationIdParamSchema, notificationListQuerySchema, sendNotificationBodySchema } from "../../schemas/notificationSchemas";
import {
  notificationMessageResultSchema,
  notificationPageSchema,
  sendNotificationResultSchema,
  unreadCountResultSchema,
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
  responses: {
    200: { json: notificationPageSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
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
  responses: {
    200: { json: unreadCountResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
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
  responses: {
    200: { json: notificationMessageResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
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
  responses: {
    200: { json: notificationMessageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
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
  responses: {
    200: { json: sendNotificationResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const notificationContractManifest = defineContractRouter({
  prefix: "/notifications",
  routes: [
    listNotificationsContract,
    unreadCountNotificationsContract,
    markAllNotificationsReadContract,
    markOneNotificationReadContract,
    sendNotificationContract,
  ],
});
