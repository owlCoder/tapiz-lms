import { Hono } from "hono";
import type { IOfficeHoursService } from "../../../Domain/services/officeHours/IOfficeHoursService";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { parseBody, parseParams, parseQuery } from "../../middleware/validate";
import {
  createSlotBodySchema,
  updateSlotBodySchema,
  slotIdParamSchema,
  subjectIdParamSchema,
  bookSlotBodySchema,
  upcomingQuerySchema,
} from "../../schemas/officeHoursSchemas";

export function createOfficeHoursRouter(service: IOfficeHoursService): Hono {
  const r = new Hono();

  // ── Assistant routes ──────────────────────────────────────────────────────────

  r.post("/slots", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, createSlotBodySchema);
    const result = await service.createSlot(c.get("user").sub, {
      subjectId: body.subjectId,
      startsAt: new Date(body.startsAt),
      endsAt: new Date(body.endsAt),
      location: body.location,
      maxBookings: body.maxBookings,
      notes: body.notes,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.get("/slots", authenticate, authorize("assistant"), async (c) => {
    const { upcoming } = parseQuery(c, upcomingQuerySchema);
    const result = await service.listByAssistant(c.get("user").sub, upcoming === "true");
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/slots/:slotId/bookings", authenticate, authorize("assistant"), async (c) => {
    const { slotId } = parseParams(c, slotIdParamSchema);
    const result = await service.getSlotBookings(c.get("user").sub, slotId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/slots/:slotId", authenticate, authorize("assistant"), async (c) => {
    const { slotId } = parseParams(c, slotIdParamSchema);
    const body = await parseBody(c, updateSlotBodySchema);
    const result = await service.updateSlot(c.get("user").sub, slotId, {
      subjectId: body.subjectId,
      startsAt: new Date(body.startsAt),
      endsAt: new Date(body.endsAt),
      location: body.location,
      maxBookings: body.maxBookings,
      notes: body.notes,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/slots/:slotId", authenticate, authorize("assistant"), async (c) => {
    const { slotId } = parseParams(c, slotIdParamSchema);
    const result = await service.deleteSlot(c.get("user").sub, slotId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    if (!result.value) return sendError(c, structuredError(MessageCode.SLOT_NOT_FOUND), 404);
    return c.json({ message: "Termin obrisan" });
  });

  // ── Student routes ────────────────────────────────────────────────────────────

  r.get("/subject/:subjectId", authenticate, authorize("student"), async (c) => {
    const { subjectId } = parseParams(c, subjectIdParamSchema);
    const result = await service.listBySubjectForStudent(c.get("user").sub, subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/slots/:slotId/book", authenticate, authorize("student"), async (c) => {
    const { slotId } = parseParams(c, slotIdParamSchema);
    const body = await parseBody(c, bookSlotBodySchema);
    const result = await service.book(c.get("user").sub, slotId, body.note ?? "");
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.delete("/slots/:slotId/book", authenticate, authorize("student"), async (c) => {
    const { slotId } = parseParams(c, slotIdParamSchema);
    const result = await service.cancelBooking(c.get("user").sub, slotId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Prijava otkazana" });
  });

  r.get("/my-bookings", authenticate, authorize("student"), async (c) => {
    const result = await service.getStudentBookings(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}
