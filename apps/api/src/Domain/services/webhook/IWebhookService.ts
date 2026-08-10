import type { Result } from "../../../shared/result";
import type { WebhookCreateInput, WebhookCreated, WebhookDelivery, WebhookEndpoint, WebhookOutboxInput, WebhookPatchInput, WebhookScope } from "../../models/Webhook";

export interface IWebhookService {
  listEndpoints(scope: WebhookScope): Promise<Result<WebhookEndpoint[]>>;
  createEndpoint(actorId: number, scope: WebhookScope, input: WebhookCreateInput): Promise<Result<WebhookCreated>>;
  getEndpoint(scope: WebhookScope, id: number): Promise<Result<WebhookEndpoint>>;
  updateEndpoint(scope: WebhookScope, id: number, input: WebhookPatchInput): Promise<Result<WebhookEndpoint>>;
  replaceSubscriptions(scope: WebhookScope, id: number, events: string[]): Promise<Result<WebhookEndpoint>>;
  deleteEndpoint(scope: WebhookScope, id: number): Promise<Result<void>>;
  rotateSecret(scope: WebhookScope, id: number): Promise<Result<{ endpoint: WebhookEndpoint; secret: string }>>;
  testDelivery(scope: WebhookScope, id: number): Promise<Result<{ accepted: boolean; statusCode: number; latencyMs: number }>>;
  listDeliveries(scope: WebhookScope, endpointId: number, page: number, limit: number): Promise<Result<{ data: WebhookDelivery[]; total: number; page: number; limit: number; totalPages: number }>>;
  retryDelivery(scope: WebhookScope, deliveryId: number): Promise<Result<WebhookDelivery>>;
  enqueue(input: WebhookOutboxInput): Promise<Result<{ id: number; eventId: string }>>;
  process(limit: number): Promise<Result<{ materialized: number; processed: number; succeeded: number; retried: number; deadLettered: number }>>;
}
