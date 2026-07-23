import { z } from "zod";

const id = z.coerce.number().int().positive();
const isoDateTime = z.string().datetime({ offset: true });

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

export const createBookingBodySchema = z
  .object({
    resourceId: z.number().int().positive(),
    startTime: isoDateTime,
    endTime: isoDateTime,
    purpose: z.string().max(500).optional().default(""),
  })
  .refine((d) => new Date(d.endTime) > new Date(d.startTime), {
    message: "Kraj mora biti posle početka",
  });

export const bookingIdParamSchema = z.object({ bookingId: id });
