import { and, asc, desc, eq, inArray, isNull, lte, lt, or, sql } from "drizzle-orm";
import type { Db } from "../../db";
import { outboxEvents, webhookDeliveries, webhookEndpoints, webhookSubscriptions } from "../../db/schema";
import type { IWebhookRepository, ClaimedWebhookDelivery } from "../../../Domain/repositories/webhook/IWebhookRepository";
import type { WebhookCreateInput, WebhookDelivery, WebhookEndpoint, WebhookOutboxInput, WebhookPatchInput, WebhookScope } from "../../../Domain/models/Webhook";
import { MessageCode } from "../../../shared/errorCode";
import { type Result } from "../../../shared/result";
import { repoTry } from "../repoTry";
import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

function scopeCondition(scope: WebhookScope) {
  return scope.facultyId !== undefined
    ? and(eq(webhookEndpoints.facultyId, scope.facultyId), isNull(webhookEndpoints.universityId))
    : and(eq(webhookEndpoints.universityId, scope.universityId!), isNull(webhookEndpoints.facultyId));
}

function model(row: typeof webhookEndpoints.$inferSelect, subscriptions: string[] = []): WebhookEndpoint {
  return { id: row.id, name: row.name, url: row.url, universityId: row.universityId, facultyId: row.facultyId, active: row.active, subscriptions, createdBy: row.createdBy, createdAt: row.createdAt, updatedAt: row.updatedAt };
}

function deliveryModel(row: { delivery: typeof webhookDeliveries.$inferSelect; event: typeof outboxEvents.$inferSelect }): WebhookDelivery {
  return { id: row.delivery.id, endpointId: row.delivery.endpointId, eventId: row.event.eventId, eventType: row.event.eventType, status: row.delivery.status as WebhookDelivery["status"], attemptCount: row.delivery.attemptCount, nextAttemptAt: row.delivery.nextAttemptAt, lastStatusCode: row.delivery.lastStatusCode, lastError: row.delivery.lastError, deliveredAt: row.delivery.deliveredAt, createdAt: row.delivery.createdAt, updatedAt: row.delivery.updatedAt };
}

export class WebhookRepository implements IWebhookRepository {
  constructor(private readonly db: Db) {}

  private async withSubscriptions(rows: Array<typeof webhookEndpoints.$inferSelect>): Promise<WebhookEndpoint[]> {
    if (!rows.length) return [];
    const ids = rows.map((row) => row.id);
    const subscriptions = await this.db.select().from(webhookSubscriptions).where(and(inArray(webhookSubscriptions.endpointId, ids), eq(webhookSubscriptions.active, true)));
    return rows.map((row) => model(row, subscriptions.filter((subscription) => subscription.endpointId === row.id).map((subscription) => subscription.eventType)));
  }

  listEndpoints(scope: WebhookScope): Promise<Result<WebhookEndpoint[]>> {
    return repoTry("WebhookRepository.listEndpoints", MessageCode.INTERNAL_ERROR, async () => this.withSubscriptions(await this.db.select().from(webhookEndpoints).where(scopeCondition(scope)).orderBy(desc(webhookEndpoints.updatedAt))));
  }

  async findEndpoint(scope: WebhookScope, id: number): Promise<Result<WebhookEndpoint | null>> {
    return repoTry("WebhookRepository.findEndpoint", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(webhookEndpoints).where(and(scopeCondition(scope), eq(webhookEndpoints.id, id))).limit(1);
      return (await this.withSubscriptions(rows))[0] ?? null;
    });
  }

  async findEndpointTarget(scope: WebhookScope, id: number): Promise<Result<{ url: string; secretCiphertext: string } | null>> {
    return repoTry("WebhookRepository.findEndpointTarget", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select({ url: webhookEndpoints.url, secretCiphertext: webhookEndpoints.secretCiphertext }).from(webhookEndpoints).where(and(scopeCondition(scope), eq(webhookEndpoints.id, id))).limit(1);
      return row ?? null;
    });
  }

  async createEndpoint(actorId: number, scope: WebhookScope, input: WebhookCreateInput, secretCiphertext: string): Promise<Result<WebhookEndpoint>> {
    return repoTry("WebhookRepository.createEndpoint", MessageCode.INTERNAL_ERROR, async () => this.db.transaction(async (tx) => {
      const inserted = await tx.insert(webhookEndpoints).values({ name: input.name, url: input.url, universityId: scope.universityId ?? null, facultyId: scope.facultyId ?? null, secretCiphertext, active: input.active ?? true, createdBy: actorId }).$returningId();
      const [row] = await tx.select().from(webhookEndpoints).where(eq(webhookEndpoints.id, inserted[0]!.id)).limit(1);
      if (input.events.length) await tx.insert(webhookSubscriptions).values(input.events.map((eventType) => ({ endpointId: row.id, eventType, active: true })));
      return model(row, input.events);
    }));
  }

  async updateEndpoint(scope: WebhookScope, id: number, input: WebhookPatchInput, secretCiphertext?: string): Promise<Result<WebhookEndpoint | null>> {
    return repoTry("WebhookRepository.updateEndpoint", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await updateAndReturn(this.db, webhookEndpoints, { ...input, ...(secretCiphertext ? { secretCiphertext } : {}), updatedAt: new Date() }, and(scopeCondition(scope), eq(webhookEndpoints.id, id))!);
      if (!row) return null;
      return (await this.withSubscriptions([row]))[0];
    });
  }

  async deactivateEndpoint(scope: WebhookScope, id: number): Promise<Result<boolean>> {
    return repoTry("WebhookRepository.deactivateEndpoint", MessageCode.INTERNAL_ERROR, async () => {
      return this.db.transaction(async (tx) => {
        const [endpoint] = await tx.select({ id: webhookEndpoints.id }).from(webhookEndpoints).where(and(scopeCondition(scope), eq(webhookEndpoints.id, id))).for("update").limit(1);
        if (!endpoint) return false;
        await tx.update(webhookEndpoints).set({ active: false, updatedAt: new Date() }).where(eq(webhookEndpoints.id, id));
        await tx.update(webhookSubscriptions).set({ active: false, updatedAt: new Date() }).where(eq(webhookSubscriptions.endpointId, id));
        return true;
      });
    });
  }

  async replaceSubscriptions(scope: WebhookScope, endpointId: number, events: string[]): Promise<Result<WebhookEndpoint | null>> {
    return repoTry("WebhookRepository.replaceSubscriptions", MessageCode.INTERNAL_ERROR, async () => this.db.transaction(async (tx) => {
      const [endpoint] = await tx.select().from(webhookEndpoints).where(and(scopeCondition(scope), eq(webhookEndpoints.id, endpointId))).limit(1);
      if (!endpoint) return null;
      await tx.update(webhookSubscriptions).set({ active: false, updatedAt: new Date() }).where(eq(webhookSubscriptions.endpointId, endpointId));
      for (const eventType of events) {
        await tx.insert(webhookSubscriptions).values({ endpointId, eventType, active: true }).onDuplicateKeyUpdate({ set: { active: true, updatedAt: new Date() } });
      }
      const active = await tx.select().from(webhookSubscriptions).where(and(eq(webhookSubscriptions.endpointId, endpointId), eq(webhookSubscriptions.active, true)));
      return model(endpoint, active.map((subscription) => subscription.eventType));
    }));
  }

  async createOutboxEvent(input: WebhookOutboxInput): Promise<Result<{ id: number; eventId: string }>> {
    return repoTry("WebhookRepository.createOutboxEvent", MessageCode.INTERNAL_ERROR, async () => {
      const row = await insertAndReturn(this.db, outboxEvents, { eventType: input.eventType, aggregateType: input.aggregateType, aggregateId: input.aggregateId ?? null, universityId: input.universityId ?? null, facultyId: input.facultyId ?? null, payload: input.payload });
      return { id: row.id, eventId: row.eventId };
    });
  }

  async materializePendingEvents(limit: number): Promise<Result<number>> {
    return repoTry("WebhookRepository.materializePendingEvents", MessageCode.INTERNAL_ERROR, async () => this.db.transaction(async (tx) => {
      const events = await tx.select().from(outboxEvents).where(isNull(outboxEvents.publishedAt)).orderBy(asc(outboxEvents.createdAt)).limit(limit);
      let materialized = 0;
      for (const event of events) {
        const scope = event.facultyId !== null ? eq(webhookEndpoints.facultyId, event.facultyId) : event.universityId !== null ? eq(webhookEndpoints.universityId, event.universityId) : undefined;
        const endpointRows = await tx.select({ endpoint: webhookEndpoints }).from(webhookEndpoints).innerJoin(webhookSubscriptions, eq(webhookSubscriptions.endpointId, webhookEndpoints.id)).where(and(eq(webhookSubscriptions.eventType, event.eventType), eq(webhookSubscriptions.active, true), eq(webhookEndpoints.active, true), ...(scope ? [scope] : [])));
        for (const { endpoint } of endpointRows) {
          await tx.insert(webhookDeliveries).values({ outboxEventId: event.id, endpointId: endpoint.id }).onDuplicateKeyUpdate({ set: { outboxEventId: sql`outbox_event_id` } });
          materialized += 1;
        }
        await tx.update(outboxEvents).set({ publishedAt: new Date() }).where(eq(outboxEvents.id, event.id));
      }
      return materialized;
    }));
  }

  async listDeliveries(scope: WebhookScope, endpointId: number, page: number, limit: number): Promise<Result<{ data: WebhookDelivery[]; total: number; page: number; limit: number; totalPages: number }>> {
    return repoTry("WebhookRepository.listDeliveries", MessageCode.INTERNAL_ERROR, async () => {
      const endpoint = await this.db.select({ id: webhookEndpoints.id }).from(webhookEndpoints).where(and(scopeCondition(scope), eq(webhookEndpoints.id, endpointId))).limit(1);
      if (!endpoint.length) return { data: [], total: 0, page, limit, totalPages: 0 };
      const rows = await this.db.select({ delivery: webhookDeliveries, event: outboxEvents }).from(webhookDeliveries).innerJoin(outboxEvents, eq(webhookDeliveries.outboxEventId, outboxEvents.id)).where(eq(webhookDeliveries.endpointId, endpointId)).orderBy(desc(webhookDeliveries.createdAt), desc(webhookDeliveries.id)).limit(limit).offset((page - 1) * limit);
      const [{ count }] = await this.db.select({ count: sql<number>`count(*)` }).from(webhookDeliveries).where(eq(webhookDeliveries.endpointId, endpointId));
      return { data: rows.map(deliveryModel), total: count, page, limit, totalPages: Math.ceil(count / limit) };
    });
  }

  async findDelivery(scope: WebhookScope, deliveryId: number): Promise<Result<WebhookDelivery | null>> {
    return repoTry("WebhookRepository.findDelivery", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select({ delivery: webhookDeliveries, event: outboxEvents }).from(webhookDeliveries).innerJoin(outboxEvents, eq(webhookDeliveries.outboxEventId, outboxEvents.id)).innerJoin(webhookEndpoints, eq(webhookDeliveries.endpointId, webhookEndpoints.id)).where(and(scopeCondition(scope), eq(webhookDeliveries.id, deliveryId))).limit(1);
      return rows[0] ? deliveryModel(rows[0]) : null;
    });
  }

  async retryDelivery(scope: WebhookScope, deliveryId: number): Promise<Result<WebhookDelivery | null>> {
    return repoTry("WebhookRepository.retryDelivery", MessageCode.INTERNAL_ERROR, async () => this.db.transaction(async (tx) => {
      const [current] = await tx.select({ id: webhookDeliveries.id })
        .from(webhookDeliveries)
        .innerJoin(webhookEndpoints, eq(webhookEndpoints.id, webhookDeliveries.endpointId))
        .where(and(eq(webhookDeliveries.id, deliveryId), or(eq(webhookDeliveries.status, "failed"), eq(webhookDeliveries.status, "dead_letter")), scopeCondition(scope)))
        .for("update").limit(1);
      if (!current) return null;
      await tx.update(webhookDeliveries).set({ status: "pending", nextAttemptAt: new Date(), lockedUntil: null, lastError: null, updatedAt: new Date() }).where(eq(webhookDeliveries.id, current.id));
      const [row] = await tx.select({ delivery: webhookDeliveries, event: outboxEvents }).from(webhookDeliveries).innerJoin(outboxEvents, eq(webhookDeliveries.outboxEventId, outboxEvents.id)).where(eq(webhookDeliveries.id, current.id)).limit(1);
      return row ? deliveryModel(row) : null;
    }));
  }

  async claimDeliveries(limit: number, leaseSeconds: number): Promise<Result<ClaimedWebhookDelivery[]>> {
    return repoTry("WebhookRepository.claimDeliveries", MessageCode.INTERNAL_ERROR, async () => {
      return this.db.transaction(async (tx) => {
        const now = new Date();
        const picked = await tx.select({ id: webhookDeliveries.id })
          .from(webhookDeliveries)
          .innerJoin(webhookEndpoints, eq(webhookEndpoints.id, webhookDeliveries.endpointId))
          .where(and(
            eq(webhookEndpoints.active, true),
            or(
              and(eq(webhookDeliveries.status, "pending"), lte(webhookDeliveries.nextAttemptAt, now)),
              and(eq(webhookDeliveries.status, "in_flight"), lt(webhookDeliveries.lockedUntil, now)),
            ),
          ))
          .orderBy(asc(webhookDeliveries.nextAttemptAt), asc(webhookDeliveries.id))
          .limit(limit)
          // No SKIP LOCKED: TiDB rejects it. A second worker waits for this short transaction, then
          // sees the rows as in_flight and passes them over.
          .for("update");
        const ids = picked.map((row) => row.id);
        if (!ids.length) return [];
        await tx.update(webhookDeliveries).set({
          status: "in_flight",
          lockedUntil: new Date(now.getTime() + leaseSeconds * 1000),
          updatedAt: now,
        }).where(inArray(webhookDeliveries.id, ids));
        const rows = await tx.select({ delivery: webhookDeliveries, endpoint: webhookEndpoints, event: outboxEvents })
          .from(webhookDeliveries)
          .innerJoin(webhookEndpoints, eq(webhookDeliveries.endpointId, webhookEndpoints.id))
          .innerJoin(outboxEvents, eq(webhookDeliveries.outboxEventId, outboxEvents.id))
          .where(inArray(webhookDeliveries.id, ids));
        return rows.map((row) => ({ ...deliveryModel({ delivery: row.delivery, event: row.event }), url: row.endpoint.url, secretCiphertext: row.endpoint.secretCiphertext, payload: row.event.payload as Record<string, unknown> }));
      });
    });
  }

  async completeDelivery(id: number, outcome: { success: boolean; statusCode: number | null; error?: string; retryAfterSeconds?: number }): Promise<Result<void>> {
    return repoTry("WebhookRepository.completeDelivery", MessageCode.INTERNAL_ERROR, async () => {
      const [current] = await this.db.select({ attemptCount: webhookDeliveries.attemptCount }).from(webhookDeliveries).where(eq(webhookDeliveries.id, id)).limit(1);
      if (!current) return;
      const attempts = current.attemptCount + 1;
      const deadLetter = !outcome.success && attempts >= 8;
      const delay = outcome.retryAfterSeconds ?? Math.min(3600, 2 ** Math.min(attempts, 10));
      await this.db.update(webhookDeliveries).set({ status: outcome.success ? "succeeded" : deadLetter ? "dead_letter" : "pending", attemptCount: attempts, nextAttemptAt: new Date(Date.now() + delay * 1000), lockedUntil: null, lastStatusCode: outcome.statusCode, lastError: outcome.error?.slice(0, 500) ?? null, deliveredAt: outcome.success ? new Date() : null, updatedAt: new Date() }).where(eq(webhookDeliveries.id, id));
    });
  }
}
