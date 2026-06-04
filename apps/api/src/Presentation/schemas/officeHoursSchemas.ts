import { z } from "zod";

const id = z.coerce.number().int().positive();
const isoDateTime = z.string().datetime({ offset: true });

export const createSlotBodySchema = z
  .object({
    subjectId: z.number().int().positive().optional().nullable(),
    startsAt: isoDateTime,
    endsAt: isoDateTime,
    location: z.string().max(200).optional().default(""),
    maxBookings: z.number().int().min(1).max(100).optional().default(1),
    notes: z.string().max(1000).optional().default(""),
  })
  .refine((d) => new Date(d.endsAt) > new Date(d.startsAt), {
    message: "Kraj mora biti posle početka",
  });

export const updateSlotBodySchema = z
  .object({
    subjectId: z.number().int().positive().optional().nullable(),
    startsAt: isoDateTime,
    endsAt: isoDateTime,
    location: z.string().max(200).optional().default(""),
    maxBookings: z.number().int().min(1).max(100).optional().default(1),
    notes: z.string().max(1000).optional().default(""),
  })
  .refine((d) => new Date(d.endsAt) > new Date(d.startsAt), {
    message: "Kraj mora biti posle početka",
  });

export const slotIdParamSchema = z.object({ slotId: id });
export const subjectIdParamSchema = z.object({ subjectId: id });

export const bookSlotBodySchema = z.object({
  note: z.string().max(500).optional().default(""),
});

export const upcomingQuerySchema = z.object({
  upcoming: z.enum(["true", "false"]).optional().default("true"),
});
