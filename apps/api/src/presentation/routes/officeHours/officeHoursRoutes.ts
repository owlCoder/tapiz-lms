import { Hono } from "hono";
import type { IOfficeHoursService } from "../../../Domain/services/officeHours/IOfficeHoursService";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  bookSlotContract,
  cancelBookingContract,
  createSlotContract,
  deleteSlotContract,
  getSlotBookingsContract,
  listBySubjectContract,
  listSlotsContract,
  myBookingsContract,
  officeHoursContractManifest,
  updateSlotContract,
} from "../../contracts/officeHours/officeHoursContracts";

export function createOfficeHoursRouter(service: IOfficeHoursService): Hono {
  const r = new Hono();

  mountContractRouter(r, officeHoursContractManifest, {
    officeHoursCreateSlot: async (c, { body }) => {
      const result = await service.createSlot(c.get("user").sub, {
        subjectId: body.subjectId,
        startsAt: new Date(body.startsAt),
        endsAt: new Date(body.endsAt),
        location: body.location,
        maxBookings: body.maxBookings,
        notes: body.notes,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, createSlotContract, 201, result.value);
    },

    officeHoursListSlots: async (c, { query }) => {
      const result = await service.listByAssistant(c.get("user").sub, query.upcoming === "true");
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listSlotsContract, 200, result.value);
    },

    officeHoursSlotBookings: async (c, { params }) => {
      const result = await service.getSlotBookings(c.get("user").sub, params.slotId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getSlotBookingsContract, 200, result.value);
    },

    officeHoursUpdateSlot: async (c, { body, params }) => {
      const result = await service.updateSlot(c.get("user").sub, params.slotId, {
        subjectId: body.subjectId,
        startsAt: new Date(body.startsAt),
        endsAt: new Date(body.endsAt),
        location: body.location,
        maxBookings: body.maxBookings,
        notes: body.notes,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, updateSlotContract, 200, result.value);
    },

    officeHoursDeleteSlot: async (c, { params }) => {
      const result = await service.deleteSlot(c.get("user").sub, params.slotId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      if (!result.value) return sendError(c, structuredError(MessageCode.SLOT_NOT_FOUND), 404);
      return respond(c, deleteSlotContract, 200, { message: "Termin obrisan" });
    },

    officeHoursBySubject: async (c, { params }) => {
      const result = await service.listBySubjectForStudent(c.get("user").sub, params.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listBySubjectContract, 200, result.value);
    },

    officeHoursBookSlot: async (c, { body, params }) => {
      const result = await service.book(c.get("user").sub, params.slotId, body.note ?? "");
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, bookSlotContract, 201, result.value);
    },

    officeHoursCancelBooking: async (c, { params }) => {
      const result = await service.cancelBooking(c.get("user").sub, params.slotId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, cancelBookingContract, 200, { message: "Prijava otkazana" });
    },

    officeHoursMyBookings: async (c) => {
      const result = await service.getStudentBookings(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, myBookingsContract, 200, result.value);
    },
  });

  return r;
}
