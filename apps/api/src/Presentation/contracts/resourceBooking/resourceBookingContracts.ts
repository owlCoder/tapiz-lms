import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  approveBookingBodySchema,
  bookingIdParamSchema,
  bookingsForDateQuerySchema,
  createBookingBodySchema,
  createResourceBodySchema,
  requestBookingBodySchema,
  resourceIdParamSchema,
  updateResourceBodySchema,
} from "../../schemas/resourceBookingSchemas";
import {
  messageResultSchema,
  resourceBookingListSchema,
  resourceBookingSchema,
  resourceListSchema,
  resourceSchema,
} from "./resourceBookingResponses";

/** Faculty manager owns the resource inventory for its own faculty. */
const resourceManageSecurity = { type: "bearer" as const, roles: ["faculty_manager" as const] };
/** Assistants and faculty managers can both view bookings / the timeline. */
const bookingSecurity = { type: "bearer" as const, roles: ["assistant" as const, "faculty_manager" as const] };
/** Assistant-only: submitting a request and cancelling/viewing their own bookings. */
const assistantSecurity = { type: "bearer" as const, roles: ["assistant" as const] };

// ── Resource inventory (faculty manager) ──────────────────────────────────────

export const createResourceContract = defineContract({
  operationId: "resourceBookingCreateResource",
  tags: ["resourceBooking"],
  method: "post",
  path: "/resources",
  security: resourceManageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createResourceBodySchema, contentType: "application/json" },
  responses: {
    201: { json: resourceSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const listResourcesContract = defineContract({
  operationId: "resourceBookingListResources",
  tags: ["resourceBooking"],
  method: "get",
  path: "/resources",
  security: resourceManageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: resourceListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const updateResourceContract = defineContract({
  operationId: "resourceBookingUpdateResource",
  tags: ["resourceBooking"],
  method: "patch",
  path: "/resources/:resourceId",
  security: resourceManageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: updateResourceBodySchema, contentType: "application/json", params: resourceIdParamSchema },
  responses: {
    200: { json: resourceSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const deleteResourceContract = defineContract({
  operationId: "resourceBookingDeleteResource",
  tags: ["resourceBooking"],
  method: "delete",
  path: "/resources/:resourceId",
  security: resourceManageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: resourceIdParamSchema },
  responses: {
    200: { json: messageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

// ── Booking (assistant + faculty manager) ─────────────────────────────────────

export const listBookableResourcesContract = defineContract({
  operationId: "resourceBookingListBookable",
  tags: ["resourceBooking"],
  method: "get",
  path: "/bookable-resources",
  security: bookingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: resourceListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const getResourceBookingsContract = defineContract({
  operationId: "resourceBookingListForResource",
  tags: ["resourceBooking"],
  method: "get",
  path: "/resources/:resourceId/bookings",
  security: bookingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: resourceIdParamSchema },
  responses: {
    200: { json: resourceBookingListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/** Day-scoped occupancy for the timeline view: same resource, filtered to `?date=YYYY-MM-DD`. */
export const getResourceBookingsForDateContract = defineContract({
  operationId: "resourceBookingListForResourceOnDate",
  tags: ["resourceBooking"],
  method: "get",
  path: "/resources/:resourceId/bookings/day",
  security: bookingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: resourceIdParamSchema, query: bookingsForDateQuerySchema },
  responses: {
    200: { json: resourceBookingListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/** FM-only: direct booking, confirmed immediately. Guest fields make it a guest booking. */
export const createBookingContract = defineContract({
  operationId: "resourceBookingCreate",
  tags: ["resourceBooking"],
  method: "post",
  path: "/bookings",
  security: resourceManageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createBookingBodySchema, contentType: "application/json" },
  responses: {
    201: { json: resourceBookingSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/** Assistant-only: submits a pending request, rejected outright (409) if it overlaps a confirmed booking. */
export const requestBookingContract = defineContract({
  operationId: "resourceBookingRequest",
  tags: ["resourceBooking"],
  method: "post",
  path: "/booking-requests",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: requestBookingBodySchema, contentType: "application/json" },
  responses: {
    201: { json: resourceBookingSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/** FM-only: pending -> confirmed, optionally overriding org-context. Emails the requesting assistant. */
export const approveBookingContract = defineContract({
  operationId: "resourceBookingApprove",
  tags: ["resourceBooking"],
  method: "post",
  path: "/bookings/:bookingId/approve",
  security: resourceManageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: approveBookingBodySchema, contentType: "application/json", params: bookingIdParamSchema },
  responses: {
    200: { json: resourceBookingSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/** FM-only: pending -> rejected. Emails the booking's contact. */
export const rejectBookingContract = defineContract({
  operationId: "resourceBookingReject",
  tags: ["resourceBooking"],
  method: "post",
  path: "/bookings/:bookingId/reject",
  security: resourceManageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: bookingIdParamSchema },
  responses: {
    200: { json: resourceBookingSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/** Assistant cancels their own confirmed booking, or FM cancels any booking on their faculty's resource. */
export const cancelBookingContract = defineContract({
  operationId: "resourceBookingCancel",
  tags: ["resourceBooking"],
  method: "delete",
  path: "/bookings/:bookingId",
  security: bookingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: bookingIdParamSchema },
  responses: {
    200: { json: messageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const myBookingsContract = defineContract({
  operationId: "resourceBookingMyBookings",
  tags: ["resourceBooking"],
  method: "get",
  path: "/my-bookings",
  security: assistantSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: resourceBookingListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/** FM approval tab: pending assistant requests across the faculty's resources. */
export const listPendingBookingsContract = defineContract({
  operationId: "resourceBookingListPending",
  tags: ["resourceBooking"],
  method: "get",
  path: "/pending-bookings",
  security: resourceManageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: resourceBookingListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const resourceBookingContractManifest = defineContractRouter({
  prefix: "/resource-booking",
  routes: [
    createResourceContract,
    listResourcesContract,
    updateResourceContract,
    deleteResourceContract,
    listBookableResourcesContract,
    getResourceBookingsContract,
    getResourceBookingsForDateContract,
    createBookingContract,
    requestBookingContract,
    approveBookingContract,
    rejectBookingContract,
    cancelBookingContract,
    myBookingsContract,
    listPendingBookingsContract,
  ],
});
