import { z } from "zod";
import { WEBHOOK_EVENTS } from "../../../Domain/models/Webhook";

export const webhookScopeSchema = z.object({ universityId: z.coerce.number().int().positive().optional(), facultyId: z.coerce.number().int().positive().optional() }).refine((value) => Boolean(value.universityId) !== Boolean(value.facultyId), { message: "Exactly one scope is required" });
export const webhookIdParamSchema = z.object({ id: z.coerce.number().int().positive() });
export const webhookDeliveryIdParamSchema = z.object({ id: z.coerce.number().int().positive() });
export const webhookCreateSchema = z.object({ name: z.string().trim().min(1).max(150), url: z.string().url().max(2000), events: z.array(z.enum(WEBHOOK_EVENTS)).min(1).max(20), active: z.boolean().optional() });
export const webhookPatchSchema = z.object({ name: z.string().trim().min(1).max(150).optional(), url: z.string().url().max(2000).optional(), active: z.boolean().optional() }).refine((value) => Object.keys(value).length > 0, { message: "At least one field is required" });
export const webhookSubscriptionsSchema = z.object({ events: z.array(z.enum(WEBHOOK_EVENTS)).max(20) });
export const webhookPageQuerySchema = webhookScopeSchema.extend({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(25) });
