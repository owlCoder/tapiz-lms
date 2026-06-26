import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  bookSlotBodySchema,
  createSlotBodySchema,
  slotIdParamSchema,
  subjectIdParamSchema,
  updateSlotBodySchema,
  upcomingQuerySchema,
} from "../../schemas/officeHoursSchemas";
import { bookingListSchema, bookingSchema, messageResultSchema, slotListSchema, slotSchema } from "./officeHoursResponses";

// ── Assistant routes ──────────────────────────────────────────────────────────

export const createSlotContract = defineContract({
  operationId: "officeHoursCreateSlot",
  tags: ["officeHours"],
  method: "post",
  path: "/slots",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: createSlotBodySchema, contentType: "application/json" },
  responses: {
    201: { json: slotSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const listSlotsContract = defineContract({
  operationId: "officeHoursListSlots",
  tags: ["officeHours"],
  method: "get",
  path: "/slots",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { query: upcomingQuerySchema },
  responses: {
    200: { json: slotListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const getSlotBookingsContract = defineContract({
  operationId: "officeHoursSlotBookings",
  tags: ["officeHours"],
  method: "get",
  path: "/slots/:slotId/bookings",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: slotIdParamSchema },
  responses: {
    200: { json: bookingListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const updateSlotContract = defineContract({
  operationId: "officeHoursUpdateSlot",
  tags: ["officeHours"],
  method: "patch",
  path: "/slots/:slotId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: updateSlotBodySchema, contentType: "application/json", params: slotIdParamSchema },
  responses: {
    200: { json: slotSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const deleteSlotContract = defineContract({
  operationId: "officeHoursDeleteSlot",
  tags: ["officeHours"],
  method: "delete",
  path: "/slots/:slotId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: slotIdParamSchema },
  responses: {
    200: { json: messageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

// ── Student routes ────────────────────────────────────────────────────────────

export const listBySubjectContract = defineContract({
  operationId: "officeHoursBySubject",
  tags: ["officeHours"],
  method: "get",
  path: "/subject/:subjectId",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: subjectIdParamSchema },
  responses: {
    200: { json: slotListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const bookSlotContract = defineContract({
  operationId: "officeHoursBookSlot",
  tags: ["officeHours"],
  method: "post",
  path: "/slots/:slotId/book",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: bookSlotBodySchema, contentType: "application/json", params: slotIdParamSchema },
  responses: {
    201: { json: bookingSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const cancelBookingContract = defineContract({
  operationId: "officeHoursCancelBooking",
  tags: ["officeHours"],
  method: "delete",
  path: "/slots/:slotId/book",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: slotIdParamSchema },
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
  operationId: "officeHoursMyBookings",
  tags: ["officeHours"],
  method: "get",
  path: "/my-bookings",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: bookingListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const officeHoursContractManifest = defineContractRouter({
  prefix: "/office-hours",
  routes: [
    createSlotContract,
    listSlotsContract,
    getSlotBookingsContract,
    updateSlotContract,
    deleteSlotContract,
    listBySubjectContract,
    bookSlotContract,
    cancelBookingContract,
    myBookingsContract,
  ],
});
