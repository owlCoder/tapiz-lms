import { Hono } from "hono";
import type { IResourceBookingService } from "../../../Domain/services/resourceBooking/IResourceBookingService";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  addRoomEquipmentContract,
  approveBookingContract,
  cancelBookingContract,
  createBookingContract,
  createResourceContract,
  createRoomContract,
  deleteResourceContract,
  deleteRoomContract,
  getResourceBookingsContract,
  getResourceBookingsForDateContract,
  getRoomBookingsContract,
  getRoomBookingsForDateContract,
  getRoomEquipmentForBookingContract,
  listBookableResourcesContract,
  listBookableRoomsContract,
  listPendingBookingsContract,
  listResourcesContract,
  listRoomEquipmentContract,
  listRoomsContract,
  myBookingsContract,
  rejectBookingContract,
  removeRoomEquipmentContract,
  requestBookingContract,
  resourceBookingContractManifest,
  updateResourceContract,
  updateRoomContract,
  updateRoomEquipmentContract,
} from "../../contracts/resourceBooking/resourceBookingContracts";

export function createResourceBookingRouter(service: IResourceBookingService): Hono {
  const r = new Hono();

  mountContractRouter(r, resourceBookingContractManifest, {
    // ── Rooms ──────────────────────────────────────────────────────────────
    resourceBookingCreateRoom: async (c, { body }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.createRoom(user.facultyId, {
        name: body.name,
        roomType: body.roomType,
        capacity: body.capacity ?? null,
        description: body.description,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, createRoomContract, 201, result.value);
    },

    resourceBookingListRooms: async (c) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.listRooms(user.facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listRoomsContract, 200, result.value);
    },

    resourceBookingUpdateRoom: async (c, { body, params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.updateRoom(user.facultyId, params.roomId, {
        name: body.name,
        roomType: body.roomType,
        capacity: body.capacity ?? null,
        description: body.description,
        isActive: body.isActive,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, updateRoomContract, 200, result.value);
    },

    resourceBookingDeleteRoom: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.deleteRoom(user.facultyId, params.roomId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      if (!result.value) return sendError(c, structuredError(MessageCode.ROOM_NOT_FOUND), 404);
      return respond(c, deleteRoomContract, 200, { message: "Prostorija obrisana" });
    },

    // ── Room equipment ───────────────────────────────────────────────────
    resourceBookingListRoomEquipment: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.listRoomEquipment(user.facultyId, params.roomId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listRoomEquipmentContract, 200, result.value);
    },

    resourceBookingAddRoomEquipment: async (c, { body, params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.addRoomEquipment(user.facultyId, params.roomId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, addRoomEquipmentContract, 201, result.value);
    },

    resourceBookingUpdateRoomEquipment: async (c, { body, params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.updateRoomEquipment(user.facultyId, params.roomId, params.equipmentId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, updateRoomEquipmentContract, 200, result.value);
    },

    resourceBookingRemoveRoomEquipment: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.removeRoomEquipment(user.facultyId, params.roomId, params.equipmentId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      if (!result.value) return sendError(c, structuredError(MessageCode.ROOM_EQUIPMENT_NOT_FOUND), 404);
      return respond(c, removeRoomEquipmentContract, 200, { message: "Oprema uklonjena" });
    },

    // ── Standalone-bookable equipment ────────────────────────────────────
    resourceBookingCreateResource: async (c, { body }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.createResource(user.facultyId, {
        name: body.name,
        equipmentType: body.equipmentType,
        capacity: body.capacity ?? null,
        description: body.description,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, createResourceContract, 201, result.value);
    },

    resourceBookingListResources: async (c) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.listResources(user.facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listResourcesContract, 200, result.value);
    },

    resourceBookingUpdateResource: async (c, { body, params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.updateResource(user.facultyId, params.resourceId, {
        name: body.name,
        equipmentType: body.equipmentType,
        capacity: body.capacity ?? null,
        description: body.description,
        isActive: body.isActive,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, updateResourceContract, 200, result.value);
    },

    resourceBookingDeleteResource: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.deleteResource(user.facultyId, params.resourceId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      if (!result.value) return sendError(c, structuredError(MessageCode.RESOURCE_NOT_FOUND), 404);
      return respond(c, deleteResourceContract, 200, { message: "Resurs obrisan" });
    },

    // ── Booking (assistant + faculty manager) ────────────────────────────
    resourceBookingListBookableRooms: async (c) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.listRoomsForBooking(user.facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listBookableRoomsContract, 200, result.value);
    },

    resourceBookingListBookable: async (c) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.listResourcesForBooking(user.facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listBookableResourcesContract, 200, result.value);
    },

    resourceBookingGetRoomEquipmentForBooking: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.listRoomEquipment(user.facultyId, params.roomId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getRoomEquipmentForBookingContract, 200, result.value);
    },

    resourceBookingListForRoom: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.listBookingsForRoom(user.facultyId, params.roomId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getRoomBookingsContract, 200, result.value);
    },

    resourceBookingListForRoomOnDate: async (c, { params, query }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.listBookingsForRoomOnDate(user.facultyId, params.roomId, query.date, query.tzOffsetMinutes);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getRoomBookingsForDateContract, 200, result.value);
    },

    resourceBookingListForResource: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.listBookingsForResource(user.facultyId, params.resourceId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getResourceBookingsContract, 200, result.value);
    },

    resourceBookingListForResourceOnDate: async (c, { params, query }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.listBookingsForResourceOnDate(user.facultyId, params.resourceId, query.date, query.tzOffsetMinutes);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getResourceBookingsForDateContract, 200, result.value);
    },

    resourceBookingCreate: async (c, { body }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.createManagedBooking(user.facultyId, {
        roomId: body.roomId,
        resourceId: body.resourceId,
        startTime: new Date(body.startTime),
        endTime: new Date(body.endTime),
        bookingType: body.bookingType,
        purpose: body.purpose,
        candidateName: body.candidateName,
        mentorName: body.mentorName,
        thesisTitle: body.thesisTitle,
        guestName: body.guestName,
        guestEmail: body.guestEmail,
        departmentId: body.departmentId,
        chairId: body.chairId,
        studyProgramId: body.studyProgramId,
        extraEquipment: body.extraEquipment,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, createBookingContract, 201, result.value);
    },

    resourceBookingRequest: async (c, { body }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.requestBooking(user.sub, user.facultyId, {
        roomId: body.roomId,
        resourceId: body.resourceId,
        startTime: new Date(body.startTime),
        endTime: new Date(body.endTime),
        bookingType: body.bookingType,
        purpose: body.purpose,
        candidateName: body.candidateName,
        mentorName: body.mentorName,
        thesisTitle: body.thesisTitle,
        departmentId: body.departmentId,
        chairId: body.chairId,
        studyProgramId: body.studyProgramId,
        extraEquipment: body.extraEquipment,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, requestBookingContract, 201, result.value);
    },

    resourceBookingApprove: async (c, { body, params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.approveBooking(user.facultyId, params.bookingId, {
        departmentId: body.departmentId,
        chairId: body.chairId,
        studyProgramId: body.studyProgramId,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, approveBookingContract, 200, result.value);
    },

    resourceBookingReject: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.rejectBooking(user.facultyId, params.bookingId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, rejectBookingContract, 200, result.value);
    },

    resourceBookingCancel: async (c, { params }) => {
      const user = c.get("user");
      const role = user.role === "faculty_manager" ? "faculty_manager" : "assistant";
      if (role === "faculty_manager" && !user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.cancelBooking(user.sub, role, user.facultyId ?? 0, params.bookingId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, cancelBookingContract, 200, { message: "Rezervacija otkazana" });
    },

    resourceBookingMyBookings: async (c) => {
      const result = await service.listMyBookings(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, myBookingsContract, 200, result.value);
    },

    resourceBookingListPending: async (c) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await service.listPendingBookings(user.facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listPendingBookingsContract, 200, result.value);
    },
  });

  return r;
}
