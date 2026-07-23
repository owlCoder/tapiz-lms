import { z } from "zod";

const id = z.coerce.number().int().positive();
const isoDateTime = z.string().datetime({ offset: true });
const orgContextFields = {
  departmentId: z.number().int().positive().nullable().optional(),
  chairId: z.number().int().positive().nullable().optional(),
  studyProgramId: z.number().int().positive().nullable().optional(),
};

export const resourceTypeSchema = z.enum(["room", "equipment", "lab"]);

export const createResourceBodySchema = z.object({
  name: z.string().min(1).max(200),
  type: resourceTypeSchema,
  capacity: z.number().int().min(0).max(100000).optional(),
  description: z.string().max(1000).optional().default(""),
});

export const updateResourceBodySchema = z.object({
  name: z.string().min(1).max(200),
  type: resourceTypeSchema,
  capacity: z.number().int().min(0).max(100000).optional(),
  description: z.string().max(1000).optional().default(""),
  isActive: z.boolean().optional(),
});

export const resourceIdParamSchema = z.object({ resourceId: id });

const timeRangeShape = {
  resourceId: z.number().int().positive(),
  startTime: isoDateTime,
  endTime: isoDateTime,
  purpose: z.string().max(500).optional().default(""),
};

/** FM direct booking — confirmed immediately. Guest fields set together mean a guest booking. */
export const createBookingBodySchema = z
  .object({
    ...timeRangeShape,
    ...orgContextFields,
    guestName: z.string().min(1).max(200).optional(),
    guestEmail: z.string().email().max(150).optional(),
  })
  .refine((d) => new Date(d.endTime) > new Date(d.startTime), { message: "Kraj mora biti posle početka" })
  .refine((d) => Boolean(d.guestName) === Boolean(d.guestEmail), { message: "Ime i email gosta se moraju uneti zajedno" });

/** Assistant request — created as pending. */
export const requestBookingBodySchema = z
  .object({ ...timeRangeShape, ...orgContextFields })
  .refine((d) => new Date(d.endTime) > new Date(d.startTime), { message: "Kraj mora biti posle početka" });

export const approveBookingBodySchema = z.object({ ...orgContextFields });

export const bookingIdParamSchema = z.object({ bookingId: id });

export const bookingsForDateQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date mora biti u formatu YYYY-MM-DD"),
});
