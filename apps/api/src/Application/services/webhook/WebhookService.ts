import { randomUUID } from "node:crypto";
import type { IWebhookRepository } from "../../../Domain/repositories/webhook/IWebhookRepository";
import type { IWebhookService } from "../../../Domain/services/webhook/IWebhookService";
import { WEBHOOK_EVENTS, type WebhookCreateInput, type WebhookOutboxInput, type WebhookPatchInput, type WebhookScope } from "../../../Domain/models/Webhook";
import { ErrCode, Ok, type Result } from "../../../shared/result";
import { MessageCode, type MessageCode as MessageCodeType } from "../../../shared/errorCode";
import { buildWebhookSignature, decryptWebhookSecret, encryptWebhookSecret, generateWebhookSecret, safeWebhookBody, validateWebhookTarget } from "./webhookSecurity";

const MAX_BATCH = 50;
const REQUEST_TIMEOUT_MS = 10_000;

function securityError(error: unknown): Result<never> {
  const code = error instanceof Error && Object.values(MessageCode).includes(error.message as MessageCodeType) ? error.message as MessageCodeType : MessageCode.WEBHOOK_TARGET_INVALID;
  return ErrCode(code);
}

function validScope(scope: WebhookScope): boolean { return (scope.facultyId !== undefined) !== (scope.universityId !== undefined); }

export class WebhookService implements IWebhookService {
  constructor(private readonly repo: IWebhookRepository) {}

  async listEndpoints(scope: WebhookScope) { return validScope(scope) ? this.repo.listEndpoints(scope) : ErrCode(MessageCode.DATA_QUALITY_SCOPE_INVALID); }

  async createEndpoint(actorId: number, scope: WebhookScope, input: WebhookCreateInput) {
    if (!validScope(scope)) return ErrCode(MessageCode.DATA_QUALITY_SCOPE_INVALID);
    if (input.events.some((event) => !(WEBHOOK_EVENTS as readonly string[]).includes(event))) return ErrCode(MessageCode.WEBHOOK_EVENT_INVALID);
    try {
      await validateWebhookTarget(input.url);
      const secret = generateWebhookSecret();
      const result = await this.repo.createEndpoint(actorId, scope, input, encryptWebhookSecret(secret));
      return result.ok ? Ok({ ...result.value, secret }) : result;
    } catch (error) { return securityError(error); }
  }

  async getEndpoint(scope: WebhookScope, id: number) {
    const result = await this.repo.findEndpoint(scope, id);
    if (!result.ok) return result;
    return result.value ? Ok(result.value) : ErrCode(MessageCode.WEBHOOK_ENDPOINT_NOT_FOUND);
  }

  async updateEndpoint(scope: WebhookScope, id: number, input: WebhookPatchInput) {
    if (input.url !== undefined) { try { await validateWebhookTarget(input.url); } catch (error) { return securityError(error); } }
    const result = await this.repo.updateEndpoint(scope, id, input);
    if (!result.ok) return result;
    return result.value ? Ok(result.value) : ErrCode(MessageCode.WEBHOOK_ENDPOINT_NOT_FOUND);
  }

  async replaceSubscriptions(scope: WebhookScope, id: number, events: string[]) {
    if (events.some((event) => !(WEBHOOK_EVENTS as readonly string[]).includes(event))) return ErrCode(MessageCode.WEBHOOK_EVENT_INVALID);
    const result = await this.repo.replaceSubscriptions(scope, id, events);
    if (!result.ok) return result;
    return result.value ? Ok(result.value) : ErrCode(MessageCode.WEBHOOK_ENDPOINT_NOT_FOUND);
  }

  async deleteEndpoint(scope: WebhookScope, id: number): Promise<Result<void>> {
    const result = await this.repo.deactivateEndpoint(scope, id);
    if (!result.ok) return result;
    return result.value ? Ok(undefined) : ErrCode(MessageCode.WEBHOOK_ENDPOINT_NOT_FOUND);
  }

  async rotateSecret(scope: WebhookScope, id: number) {
    const endpoint = await this.repo.findEndpoint(scope, id);
    if (!endpoint.ok) return endpoint;
    if (!endpoint.value) return ErrCode(MessageCode.WEBHOOK_ENDPOINT_NOT_FOUND);
    try {
      const secret = generateWebhookSecret();
      const updated = await this.repo.updateEndpoint(scope, id, {}, encryptWebhookSecret(secret));
      if (!updated.ok) return updated;
      if (!updated.value) return ErrCode(MessageCode.WEBHOOK_ENDPOINT_NOT_FOUND);
      return Ok({ endpoint: updated.value, secret });
    } catch (error) { return securityError(error); }
  }

  async testDelivery(scope: WebhookScope, id: number) {
    const target = await this.repo.findEndpointTarget(scope, id);
    if (!target.ok) return target;
    if (!target.value) return ErrCode(MessageCode.WEBHOOK_ENDPOINT_NOT_FOUND);
    try {
      const url = await validateWebhookTarget(target.value.url);
      const secret = decryptWebhookSecret(target.value.secretCiphertext);
      const payload = safeWebhookBody({ id: randomUUID(), type: "webhook.test", version: 1, data: { source: "tapiz" } });
      const response = await this.send(url, secret, "webhook.test", payload);
      return Ok({ accepted: response.status >= 200 && response.status < 300, statusCode: response.status, latencyMs: response.latencyMs });
    } catch (error) { return securityError(error); }
  }

  async listDeliveries(scope: WebhookScope, endpointId: number, page: number, limit: number) {
    const endpoint = await this.repo.findEndpoint(scope, endpointId);
    if (!endpoint.ok) return endpoint;
    if (!endpoint.value) return ErrCode(MessageCode.WEBHOOK_ENDPOINT_NOT_FOUND);
    return this.repo.listDeliveries(scope, endpointId, page, limit);
  }

  async retryDelivery(scope: WebhookScope, deliveryId: number) {
    const existing = await this.repo.findDelivery(scope, deliveryId);
    if (!existing.ok) return existing;
    if (!existing.value) return ErrCode(MessageCode.WEBHOOK_DELIVERY_NOT_FOUND);
    const result = await this.repo.retryDelivery(scope, deliveryId);
    if (!result.ok) return result;
    return result.value ? Ok(result.value) : ErrCode(MessageCode.WEBHOOK_DELIVERY_RETRY_INVALID);
  }

  enqueue(input: WebhookOutboxInput) { return this.repo.createOutboxEvent(input); }

  async process(limit: number) {
    const bounded = Math.max(1, Math.min(MAX_BATCH, Math.floor(limit || MAX_BATCH)));
    const materialized = await this.repo.materializePendingEvents(bounded);
    if (!materialized.ok) return materialized;
    const claimed = await this.repo.claimDeliveries(bounded, 60);
    if (!claimed.ok) return claimed;
    let succeeded = 0; let retried = 0; let deadLettered = 0;
    for (const delivery of claimed.value) {
      let outcome: { success: boolean; statusCode: number | null; error?: string; retryAfterSeconds?: number };
      try {
        const url = await validateWebhookTarget(delivery.url);
        const secret = decryptWebhookSecret(delivery.secretCiphertext);
        const body = safeWebhookBody({ id: delivery.eventId, type: delivery.eventType, version: 1, data: delivery.payload });
        const response = await this.send(url, secret, delivery.eventType, body);
        outcome = { success: response.status >= 200 && response.status < 300, statusCode: response.status, error: response.status >= 200 && response.status < 300 ? undefined : `remote_status_${response.status}`, retryAfterSeconds: retryAfter(response.headers.get("retry-after")) };
      } catch (error) {
        outcome = { success: false, statusCode: null, error: error instanceof Error ? error.message : "delivery_failed" };
      }
      const completed = await this.repo.completeDelivery(delivery.id, outcome);
      if (!completed.ok) continue;
      if (outcome.success) succeeded += 1;
      else if (delivery.attemptCount + 1 >= 8) deadLettered += 1;
      else retried += 1;
    }
    return Ok({ materialized: materialized.value, processed: claimed.value.length, succeeded, retried, deadLettered });
  }

  private async send(url: URL, secret: string, eventType: string, body: string): Promise<{ status: number; headers: Headers; latencyMs: number }> {
    const timestamp = Math.floor(Date.now() / 1000);
    const started = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(url, { method: "POST", redirect: "error", signal: controller.signal, headers: { "content-type": "application/json", "user-agent": "Tapiz-Webhook/1.0", "x-tapiz-event": eventType, "x-tapiz-delivery": randomUUID(), "x-tapiz-timestamp": String(timestamp), "x-tapiz-signature": buildWebhookSignature(secret, timestamp, body) }, body });
      return { status: response.status, headers: response.headers, latencyMs: Date.now() - started };
    } finally { clearTimeout(timeout); }
  }
}

function retryAfter(value: string | null): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, Math.min(3600, Math.floor(seconds)));
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, Math.min(3600, Math.ceil((date - Date.now()) / 1000))) : undefined;
}
