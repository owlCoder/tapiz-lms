import { z } from "zod";

export const agendaKindSchema = z.enum(["lecture", "timetable", "quiz", "practical", "form", "exam", "office_hours"]);
export const agendaStatusSchema = z.enum(["upcoming", "open", "closed", "completed", "registered", "submitted", "responded"]);
/** Deliberately an entity reference, never a user-provided URL. */
export const agendaTargetSchema = z.object({ type: agendaKindSchema, entityId: z.int(), subjectId: z.int().nullable() });
export const agendaItemSchema = z.object({
  id: z.string(), kind: agendaKindSchema, title: z.string(), subjectId: z.int().nullable(), subjectName: z.string().nullable(),
  startsAt: z.string(), endsAt: z.string().nullable(), status: agendaStatusSchema, location: z.string().nullable(), target: agendaTargetSchema,
});
export const agendaSchema = z.object({ start: z.string(), end: z.string(), items: z.array(agendaItemSchema) });
