import { z } from "zod";

const id = z.coerce.number().int().positive();
const isoDateTime = z.string().datetime({ offset: true });
const orgContextFields = {
  departmentId: z.number().int().positive().nullable().optional(),
  chairId: z.number().int().positive().nullable().optional(),
  studyProgramId: z.number().int().positive().nullable().optional(),
};

export const roomTypeSchema = z.enum(["classroom", "lecture_hall", "lab", "office", "defense_hall"]);
export const bookingTypeSchema = z.enum(["lecture", "exercise", "meeting", "defense", "other"]);

// ── Rooms ──────────────────────────────────────────────────────────────────

export const createRoomBodySchema = z.object({
  name: z.string().min(1).max(200),
  roomType: roomTypeSchema,
  capacity: z.number().int().min(0).max(100000).optional(),
  description: z.string().max(1000).optional().default(""),
});

export const updateRoomBodySchema = z.object({
  name: z.string().min(1).max(200),
  roomType: roomTypeSchema,
  capacity: z.number().int().min(0).max(100000).optional(),
  description: z.string().max(1000).optional().default(""),
  isActive: z.boolean().optional(),
});

export const roomIdParamSchema = z.object({ roomId: id });

export const roomEquipmentIdParamSchema = z.object({ roomId: id, equipmentId: id });

export const addRoomEquipmentBodySchema = z.object({
  name: z.string().min(1).max(200),
  quantity: z.number().int().min(1).max(10000).optional().default(1),
  note: z.string().max(500).optional().default(""),
});

export const updateRoomEquipmentBodySchema = z.object({
  name: z.string().min(1).max(200),
  quantity: z.number().int().min(1).max(10000).optional().default(1),
  note: z.string().max(500).optional().default(""),
});

// ── Standalone-bookable equipment ───────────────────────────────────────────

export const createResourceBodySchema = z.object({
  name: z.string().min(1).max(200),
  equipmentType: z.string().max(50).optional().default(""),
  capacity: z.number().int().min(0).max(100000).optional(),
  description: z.string().max(1000).optional().default(""),
});

export const updateResourceBodySchema = z.object({
  name: z.string().min(1).max(200),
  equipmentType: z.string().max(50).optional().default(""),
  capacity: z.number().int().min(0).max(100000).optional(),
  description: z.string().max(1000).optional().default(""),
  isActive: z.boolean().optional(),
});

export const resourceIdParamSchema = z.object({ resourceId: id });

// ── Bookings ─────────────────────────────────────────────────────────────

const extraEquipmentSchema = z.array(z.object({
  resourceId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(1000),
})).max(50).optional().default([]);

/** Exactly one of `roomId`/`resourceId`; defense fields required together only when `bookingType === "defense"`. */
const targetAndTimeShape = {
  roomId: z.number().int().positive().optional(),
  resourceId: z.number().int().positive().optional(),
  startTime: isoDateTime,
  endTime: isoDateTime,
  bookingType: bookingTypeSchema.optional().default("lecture"),
  purpose: z.string().max(500).optional().default(""),
  candidateName: z.string().max(200).optional(),
  mentorName: z.string().max(200).optional(),
  thesisTitle: z.string().max(300).optional(),
  extraEquipment: extraEquipmentSchema,
};

interface TargetAndTimeShape {
  roomId?: number;
  resourceId?: number;
  startTime: string;
  endTime: string;
  bookingType: "lecture" | "exercise" | "meeting" | "defense" | "other";
  candidateName?: string;
  mentorName?: string;
  thesisTitle?: string;
}

/** Shared cross-field validation for both create-booking bodies (target exclusivity, time range, defense fields). */
function targetAndTimeSuperRefine(d: TargetAndTimeShape, ctx: z.RefinementCtx): void {
  if (new Date(d.endTime) <= new Date(d.startTime)) {
    ctx.addIssue({ code: "custom", message: "Kraj mora biti posle početka", path: ["endTime"] });
  }
  if ((d.roomId != null) === (d.resourceId != null)) {
    ctx.addIssue({ code: "custom", message: "Mora biti izabrana tačno jedna prostorija ili resurs", path: ["roomId"] });
  }
  if (d.bookingType === "defense" && !(d.candidateName?.trim() && d.mentorName?.trim() && d.thesisTitle?.trim())) {
    ctx.addIssue({ code: "custom", message: "Odbrana zahteva kandidata, mentora i naziv rada", path: ["candidateName"] });
  }
}

/** FM direct booking — confirmed immediately. Guest fields set together mean a guest booking; `bookedForAssistantId` books on behalf of an existing faculty assistant/instructor instead. The two are mutually exclusive. */
export const createBookingBodySchema = z
  .object({
    ...targetAndTimeShape,
    ...orgContextFields,
    guestName: z.string().min(1).max(200).optional(),
    guestEmail: z.string().email().max(150).optional(),
    bookedForAssistantId: z.coerce.number().int().positive().optional(),
  })
  .superRefine(targetAndTimeSuperRefine)
  .refine((d) => Boolean(d.guestName) === Boolean(d.guestEmail), { message: "Ime i email gosta se moraju uneti zajedno" })
  .refine((d) => !(d.bookedForAssistantId != null && (d.guestName || d.guestEmail)), { message: "Rezervacija za nastavnika i za gosta se međusobno isključuju", path: ["bookedForAssistantId"] });

/** Assistant request — created as pending. */
export const requestBookingBodySchema = z
  .object({ ...targetAndTimeShape, ...orgContextFields })
  .superRefine(targetAndTimeSuperRefine);

export const approveBookingBodySchema = z.object({ ...orgContextFields });

export const bookingIdParamSchema = z.object({ bookingId: id });

export const bookingsForDateQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date mora biti u formatu YYYY-MM-DD"),
  // Client's local UTC offset in minutes (`Date.getTimezoneOffset()`), so the server can compute
  // the day window in the client's local calendar day instead of assuming UTC. Optional/defaults
  // to 0 (UTC) for backward compatibility with callers that don't send it.
  tzOffsetMinutes: z.coerce.number().int().min(-720).max(840).optional().default(0),
});
