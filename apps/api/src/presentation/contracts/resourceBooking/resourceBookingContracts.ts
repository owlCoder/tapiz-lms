import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import {
  addRoomEquipmentBodySchema,
  approveBookingBodySchema,
  bookingIdParamSchema,
  bookingsForDateQuerySchema,
  createBookingBodySchema,
  createResourceBodySchema,
  createRoomBodySchema,
  requestBookingBodySchema,
  resourceIdParamSchema,
  roomEquipmentIdParamSchema,
  roomIdParamSchema,
  updateResourceBodySchema,
  updateRoomBodySchema,
  updateRoomEquipmentBodySchema,
} from "../../schemas/resourceBooking/resourceBookingSchemas";
import {
  messageResultSchema,
  resourceBookingListSchema,
  resourceBookingSchema,
  resourceListSchema,
  resourceSchema,
  roomEquipmentListSchema,
  roomEquipmentSchema,
  roomListSchema,
  roomSchema,
} from "./resourceBookingResponses";

/** Faculty manager owns the room/resource inventory for its own faculty. */
const resourceManageSecurity = { type: "bearer" as const, roles: ["faculty_manager" as const] };
/** Assistants and faculty managers can both view bookings / the timeline. */
const bookingSecurity = { type: "bearer" as const, roles: ["assistant" as const, "faculty_manager" as const] };
/** Assistant-only: submitting a request and cancelling/viewing their own bookings. */
const assistantSecurity = { type: "bearer" as const, roles: ["assistant" as const] };

// ── Rooms (faculty manager) ────────────────────────────────────────────────

export const createRoomContract = defineContract({
  operationId: "resourceBookingCreateRoom",
  tags: ["resourceBooking"],
  method: "post",
  path: "/rooms",
  security: resourceManageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createRoomBodySchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: roomSchema },
  }, [400, 401, 403, 500]),
});

export const listRoomsContract = defineContract({
  operationId: "resourceBookingListRooms",
  tags: ["resourceBooking"],
  method: "get",
  path: "/rooms",
  security: resourceManageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({
    200: { json: roomListSchema },
  }, [401, 403, 500]),
});

export const updateRoomContract = defineContract({
  operationId: "resourceBookingUpdateRoom",
  tags: ["resourceBooking"],
  method: "patch",
  path: "/rooms/:roomId",
  security: resourceManageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: updateRoomBodySchema, contentType: "application/json", params: roomIdParamSchema },
  responses: withErrors({
    200: { json: roomSchema },
  }, [400, 401, 403, 404, 500]),
});

export const deleteRoomContract = defineContract({
  operationId: "resourceBookingDeleteRoom",
  tags: ["resourceBooking"],
  method: "delete",
  path: "/rooms/:roomId",
  security: resourceManageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: roomIdParamSchema },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [400, 401, 403, 404, 500]),
});

// ── Room equipment (fixed inventory, faculty manager) ──────────────────────

export const listRoomEquipmentContract = defineContract({
  operationId: "resourceBookingListRoomEquipment",
  tags: ["resourceBooking"],
  method: "get",
  path: "/rooms/:roomId/equipment",
  security: resourceManageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: roomIdParamSchema },
  responses: withErrors({
    200: { json: roomEquipmentListSchema },
  }, [401, 403, 404, 500]),
});

export const addRoomEquipmentContract = defineContract({
  operationId: "resourceBookingAddRoomEquipment",
  tags: ["resourceBooking"],
  method: "post",
  path: "/rooms/:roomId/equipment",
  security: resourceManageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: addRoomEquipmentBodySchema, contentType: "application/json", params: roomIdParamSchema },
  responses: withErrors({
    201: { json: roomEquipmentSchema },
  }, [400, 401, 403, 404, 500]),
});

export const updateRoomEquipmentContract = defineContract({
  operationId: "resourceBookingUpdateRoomEquipment",
  tags: ["resourceBooking"],
  method: "patch",
  path: "/rooms/:roomId/equipment/:equipmentId",
  security: resourceManageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: updateRoomEquipmentBodySchema, contentType: "application/json", params: roomEquipmentIdParamSchema },
  responses: withErrors({
    200: { json: roomEquipmentSchema },
  }, [400, 401, 403, 404, 500]),
});

export const removeRoomEquipmentContract = defineContract({
  operationId: "resourceBookingRemoveRoomEquipment",
  tags: ["resourceBooking"],
  method: "delete",
  path: "/rooms/:roomId/equipment/:equipmentId",
  security: resourceManageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: roomEquipmentIdParamSchema },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [400, 401, 403, 404, 500]),
});

// ── Standalone-bookable equipment inventory (faculty manager) ──────────────

export const createResourceContract = defineContract({
  operationId: "resourceBookingCreateResource",
  tags: ["resourceBooking"],
  method: "post",
  path: "/resources",
  security: resourceManageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createResourceBodySchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: resourceSchema },
  }, [400, 401, 403, 500]),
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
  responses: withErrors({
    200: { json: resourceListSchema },
  }, [401, 403, 500]),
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
  responses: withErrors({
    200: { json: resourceSchema },
  }, [400, 401, 403, 404, 500]),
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
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [400, 401, 403, 404, 500]),
});

// ── Booking (assistant + faculty manager) ─────────────────────────────────────

export const listBookableRoomsContract = defineContract({
  operationId: "resourceBookingListBookableRooms",
  tags: ["resourceBooking"],
  method: "get",
  path: "/bookable-rooms",
  security: bookingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({
    200: { json: roomListSchema },
  }, [401, 403, 500]),
});

export const listBookableResourcesContract = defineContract({
  operationId: "resourceBookingListBookable",
  tags: ["resourceBooking"],
  method: "get",
  path: "/bookable-resources",
  security: bookingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({
    200: { json: resourceListSchema },
  }, [401, 403, 500]),
});

/** Read-only room equipment lookup for the booking flow (a room's fixed inventory shown alongside the picker). */
export const getRoomEquipmentForBookingContract = defineContract({
  operationId: "resourceBookingGetRoomEquipmentForBooking",
  tags: ["resourceBooking"],
  method: "get",
  path: "/bookable-rooms/:roomId/equipment",
  security: bookingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: roomIdParamSchema },
  responses: withErrors({
    200: { json: roomEquipmentListSchema },
  }, [401, 403, 404, 500]),
});

export const getRoomBookingsContract = defineContract({
  operationId: "resourceBookingListForRoom",
  tags: ["resourceBooking"],
  method: "get",
  path: "/rooms/:roomId/bookings",
  security: bookingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: roomIdParamSchema },
  responses: withErrors({
    200: { json: resourceBookingListSchema },
  }, [400, 401, 403, 404, 500]),
});

/** Day-scoped occupancy for the timeline view: same room, filtered to `?date=YYYY-MM-DD`. */
export const getRoomBookingsForDateContract = defineContract({
  operationId: "resourceBookingListForRoomOnDate",
  tags: ["resourceBooking"],
  method: "get",
  path: "/rooms/:roomId/bookings/day",
  security: bookingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: roomIdParamSchema, query: bookingsForDateQuerySchema },
  responses: withErrors({
    200: { json: resourceBookingListSchema },
  }, [400, 401, 403, 404, 500]),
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
  responses: withErrors({
    200: { json: resourceBookingListSchema },
  }, [400, 401, 403, 404, 500]),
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
  responses: withErrors({
    200: { json: resourceBookingListSchema },
  }, [400, 401, 403, 404, 500]),
});

/** FM-only: direct booking, confirmed immediately. Guest fields make it a guest booking. Targets exactly one of roomId/resourceId. */
export const createBookingContract = defineContract({
  operationId: "resourceBookingCreate",
  tags: ["resourceBooking"],
  method: "post",
  path: "/bookings",
  security: resourceManageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createBookingBodySchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: resourceBookingSchema },
  }, [400, 401, 403, 404, 409, 500]),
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
  responses: withErrors({
    201: { json: resourceBookingSchema },
  }, [400, 401, 403, 404, 409, 500]),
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
  responses: withErrors({
    200: { json: resourceBookingSchema },
  }, [400, 401, 403, 404, 409, 500]),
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
  responses: withErrors({
    200: { json: resourceBookingSchema },
  }, [400, 401, 403, 404, 409, 500]),
});

/** Assistant cancels their own confirmed booking, or FM cancels any booking on their faculty's room/resource. */
export const cancelBookingContract = defineContract({
  operationId: "resourceBookingCancel",
  tags: ["resourceBooking"],
  method: "delete",
  path: "/bookings/:bookingId",
  security: bookingSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: bookingIdParamSchema },
  responses: withErrors({
    200: { json: messageResultSchema },
  }, [400, 401, 403, 404, 500]),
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
  responses: withErrors({
    200: { json: resourceBookingListSchema },
  }, [401, 403, 500]),
});

/** FM approval tab: pending assistant requests across the faculty's rooms and resources. */
export const listPendingBookingsContract = defineContract({
  operationId: "resourceBookingListPending",
  tags: ["resourceBooking"],
  method: "get",
  path: "/pending-bookings",
  security: resourceManageSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({
    200: { json: resourceBookingListSchema },
  }, [401, 403, 500]),
});

export const resourceBookingContractManifest = defineContractRouter({
  prefix: "/resource-booking",
  routes: [
    createRoomContract,
    listRoomsContract,
    updateRoomContract,
    deleteRoomContract,
    listRoomEquipmentContract,
    addRoomEquipmentContract,
    updateRoomEquipmentContract,
    removeRoomEquipmentContract,
    createResourceContract,
    listResourcesContract,
    updateResourceContract,
    deleteResourceContract,
    listBookableRoomsContract,
    listBookableResourcesContract,
    getRoomEquipmentForBookingContract,
    getRoomBookingsContract,
    getRoomBookingsForDateContract,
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
