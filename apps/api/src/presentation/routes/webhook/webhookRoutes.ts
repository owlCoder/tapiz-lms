import { Hono } from "hono";
import { timingSafeEqual } from "node:crypto";
import type { JwtPayload } from "../../../Domain/types";
import type { IWebhookService } from "../../../Domain/services/webhook/IWebhookService";
import { webhookContractManifest, webhookEndpointCreateContract, webhookEndpointDeleteContract, webhookEndpointGetContract, webhookEndpointListContract, webhookEndpointPatchContract, webhookDeliveryListContract, webhookDeliveryRetryContract, webhookRotateSecretContract, webhookSubscriptionsPutContract, webhookTestContract } from "../../contracts/webhook/webhookContracts";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { sendError } from "../../middleware/errorHandler";
import { WEBHOOK_EVENTS, type WebhookDeliveryStatus, type WebhookEventType, type WebhookScope } from "../../../Domain/models/Webhook";

export function createWebhookRouter(service: IWebhookService): Hono {
  const r = new Hono();
  r.post("/process", async (c) => {
    const secret = process.env.CRON_SECRET;
    const provided = Buffer.from(c.req.header("authorization") ?? "");
    const expected = Buffer.from(`Bearer ${secret ?? ""}`);
    if (!secret || provided.length !== expected.length || !timingSafeEqual(provided, expected)) return c.json({ error: "Unauthorized" }, 401);
    const result = await service.process(Number(c.req.query("limit") ?? 50));
    return result.ok ? c.json(result.value, 200) : sendError(c, result.error, result.statusCode);
  });
  mountContractRouter(r, webhookContractManifest, {
    webhookEndpointList: async (c, { query }) => {
      const result = await service.listEndpoints(scopeFor(c.get("user"), query));
      return result.ok ? respond(c, webhookEndpointListContract, 200, result.value.map(serializeEndpoint)) : sendError(c, result.error, result.statusCode);
    },
    webhookEndpointCreate: async (c, { query, body }) => {
      const user = c.get("user"); const result = await service.createEndpoint(user.sub, scopeFor(user, query), body);
      return result.ok ? respond(c, webhookEndpointCreateContract, 201, serializeCreated(result.value)) : sendError(c, result.error, result.statusCode);
    },
    webhookEndpointGet: async (c, { params, query }) => {
      const result = await service.getEndpoint(scopeFor(c.get("user"), query), params.id);
      return result.ok ? respond(c, webhookEndpointGetContract, 200, serializeEndpoint(result.value)) : sendError(c, result.error, result.statusCode);
    },
    webhookEndpointPatch: async (c, { params, query, body }) => {
      const result = await service.updateEndpoint(scopeFor(c.get("user"), query), params.id, body);
      return result.ok ? respond(c, webhookEndpointPatchContract, 200, serializeEndpoint(result.value)) : sendError(c, result.error, result.statusCode);
    },
    webhookEndpointDelete: async (c, { params, query }) => {
      const result = await service.deleteEndpoint(scopeFor(c.get("user"), query), params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, webhookEndpointDeleteContract, 204, undefined);
    },
    webhookRotateSecret: async (c, { params, query }) => {
      const result = await service.rotateSecret(scopeFor(c.get("user"), query), params.id);
      return result.ok ? respond(c, webhookRotateSecretContract, 200, serializeCreated({ ...result.value.endpoint, secret: result.value.secret })) : sendError(c, result.error, result.statusCode);
    },
    webhookTest: async (c, { params, query }) => {
      const result = await service.testDelivery(scopeFor(c.get("user"), query), params.id);
      return result.ok ? respond(c, webhookTestContract, 200, result.value) : sendError(c, result.error, result.statusCode);
    },
    webhookSubscriptionsPut: async (c, { params, query, body }) => {
      const result = await service.replaceSubscriptions(scopeFor(c.get("user"), query), params.id, body.events);
      return result.ok ? respond(c, webhookSubscriptionsPutContract, 200, serializeEndpoint(result.value)) : sendError(c, result.error, result.statusCode);
    },
    webhookDeliveryList: async (c, { params, query }) => {
      const result = await service.listDeliveries(scopeFor(c.get("user"), query), params.id, query.page, query.limit);
      return result.ok ? respond(c, webhookDeliveryListContract, 200, { ...result.value, data: result.value.data.map(serializeDelivery) }) : sendError(c, result.error, result.statusCode);
    },
    webhookDeliveryRetry: async (c, { params, query }) => {
      const result = await service.retryDelivery(scopeFor(c.get("user"), query), params.id);
      return result.ok ? respond(c, webhookDeliveryRetryContract, 200, serializeDelivery(result.value)) : sendError(c, result.error, result.statusCode);
    },
  });
  return r;
}

function scopeFor(user: Pick<JwtPayload, "role" | "universityId" | "facultyId">, requested: WebhookScope): WebhookScope {
  if (user.role === "faculty_manager") return { facultyId: user.facultyId ?? undefined };
  return requested;
}
function serializeEndpoint(endpoint: { id: number; name: string; url: string; universityId: number | null; facultyId: number | null; active: boolean; subscriptions: string[]; createdBy: number; createdAt: Date; updatedAt: Date }) {
  return { ...endpoint, subscriptions: endpoint.subscriptions.map(toWebhookEvent), createdAt: endpoint.createdAt.toISOString(), updatedAt: endpoint.updatedAt.toISOString() };
}
function serializeCreated(endpoint: { id: number; name: string; url: string; universityId: number | null; facultyId: number | null; active: boolean; subscriptions: string[]; createdBy: number; createdAt: Date; updatedAt: Date; secret: string }) {
  return { ...serializeEndpoint(endpoint), secret: endpoint.secret };
}
function serializeDelivery(delivery: { id: number; endpointId: number; eventId: string; eventType: string; status: string; attemptCount: number; nextAttemptAt: Date; lastStatusCode: number | null; lastError: string | null; deliveredAt: Date | null; createdAt: Date; updatedAt: Date }) {
  return { ...delivery, status: toDeliveryStatus(delivery.status), nextAttemptAt: delivery.nextAttemptAt.toISOString(), deliveredAt: delivery.deliveredAt?.toISOString() ?? null, createdAt: delivery.createdAt.toISOString(), updatedAt: delivery.updatedAt.toISOString() };
}

function toWebhookEvent(value: string): WebhookEventType {
  if ((WEBHOOK_EVENTS as readonly string[]).includes(value)) return value as WebhookEventType;
  throw new Error(`Unsupported webhook event: ${value}`);
}

function toDeliveryStatus(value: string): WebhookDeliveryStatus {
  if (["pending", "in_flight", "succeeded", "failed", "dead_letter"].includes(value)) return value as WebhookDeliveryStatus;
  throw new Error(`Unsupported webhook delivery status: ${value}`);
}
