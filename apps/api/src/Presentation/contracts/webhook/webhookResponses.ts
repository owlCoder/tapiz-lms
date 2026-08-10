import { z } from "zod";
import { WEBHOOK_EVENTS } from "../../../Domain/models/Webhook";

export const webhookEndpointSchema = z.object({ id: z.number().int(), name: z.string(), url: z.string(), universityId: z.number().int().nullable(), facultyId: z.number().int().nullable(), active: z.boolean(), subscriptions: z.array(z.enum(WEBHOOK_EVENTS)), createdBy: z.number().int(), createdAt: z.string(), updatedAt: z.string() });
export const webhookCreatedSchema = webhookEndpointSchema.extend({ secret: z.string() });
export const webhookEndpointListSchema = z.array(webhookEndpointSchema);
export const webhookSubscriptionSchema = z.object({ events: z.array(z.enum(WEBHOOK_EVENTS)) });
export const webhookTestSchema = z.object({ accepted: z.boolean(), statusCode: z.number().int(), latencyMs: z.number().int().nonnegative() });
export const webhookDeliverySchema = z.object({ id: z.number().int(), endpointId: z.number().int(), eventId: z.string(), eventType: z.string(), status: z.enum(["pending", "in_flight", "succeeded", "failed", "dead_letter"]), attemptCount: z.number().int(), nextAttemptAt: z.string(), lastStatusCode: z.number().int().nullable(), lastError: z.string().nullable(), deliveredAt: z.string().nullable(), createdAt: z.string(), updatedAt: z.string() });
export const webhookDeliveryPageSchema = z.object({ data: z.array(webhookDeliverySchema), total: z.number().int(), page: z.number().int(), limit: z.number().int(), totalPages: z.number().int() });
export const webhookProcessSchema = z.object({ materialized: z.number().int(), processed: z.number().int(), succeeded: z.number().int(), retried: z.number().int(), deadLettered: z.number().int() });
