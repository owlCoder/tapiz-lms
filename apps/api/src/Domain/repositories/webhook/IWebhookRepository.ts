import type { Result } from "../../../shared/result";
import type { WebhookCreateInput, WebhookDelivery, WebhookEndpoint, WebhookOutboxInput, WebhookPatchInput, WebhookScope } from "../../models/Webhook";

export interface ClaimedWebhookDelivery extends WebhookDelivery {
  url: string; secretCiphertext: string; eventId: string; eventType: string; payload: Record<string, unknown>;
}

export interface IWebhookRepository {
  listEndpoints(scope: WebhookScope): Promise<Result<WebhookEndpoint[]>>;
  findEndpoint(scope: WebhookScope, id: number): Promise<Result<WebhookEndpoint | null>>;
  findEndpointTarget(scope: WebhookScope, id: number): Promise<Result<{ url: string; secretCiphertext: string } | null>>;
  createEndpoint(actorId: number, scope: WebhookScope, input: WebhookCreateInput, secretCiphertext: string): Promise<Result<WebhookEndpoint>>;
  updateEndpoint(scope: WebhookScope, id: number, input: WebhookPatchInput, secretCiphertext?: string): Promise<Result<WebhookEndpoint | null>>;
  deactivateEndpoint(scope: WebhookScope, id: number): Promise<Result<boolean>>;
  replaceSubscriptions(scope: WebhookScope, endpointId: number, events: string[]): Promise<Result<WebhookEndpoint | null>>;
  createOutboxEvent(input: WebhookOutboxInput): Promise<Result<{ id: number; eventId: string }>>;
  materializePendingEvents(limit: number): Promise<Result<number>>;
  listDeliveries(scope: WebhookScope, endpointId: number, page: number, limit: number): Promise<Result<{ data: WebhookDelivery[]; total: number; page: number; limit: number; totalPages: number }>>;
  findDelivery(scope: WebhookScope, deliveryId: number): Promise<Result<WebhookDelivery | null>>;
  retryDelivery(scope: WebhookScope, deliveryId: number): Promise<Result<WebhookDelivery | null>>;
  claimDeliveries(limit: number, leaseSeconds: number): Promise<Result<ClaimedWebhookDelivery[]>>;
  completeDelivery(id: number, outcome: { success: boolean; statusCode: number | null; error?: string; retryAfterSeconds?: number }): Promise<Result<void>>;
}
