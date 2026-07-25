import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { notificationIdParamSchema, notificationListQuerySchema, sendNotificationBodySchema, setNotificationSnoozeBodySchema } from "../../schemas/notificationSchemas";
import {
  notificationMessageResultSchema,
  notificationPageSchema,
  notificationSnoozeResultSchema,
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

export const getNotificationSnoozeContract = defineContract({
  operationId: "notificationGetSnooze",
  tags: ["notifications"],
  method: "get",
  path: "/snooze",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: notificationSnoozeResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const setNotificationSnoozeContract = defineContract({
  operationId: "notificationSetSnooze",
  tags: ["notifications"],
  method: "put",
  path: "/snooze",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: setNotificationSnoozeBodySchema, contentType: "application/json" },
  responses: {
    200: { json: notificationSnoozeResultSchema },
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
    // Literal /snooze before the /:id param routes — mountContractRouter registers in manifest
    // order, so a later literal path would be shadowed and parse as id="snooze".
    getNotificationSnoozeContract,
    setNotificationSnoozeContract,
    markOneNotificationReadContract,
    sendNotificationContract,
  ],
});
