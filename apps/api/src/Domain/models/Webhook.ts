export const WEBHOOK_EVENTS = [
  "api.contract.changed",
  "data_quality.remediation.completed",
  "sis.sync.completed",
  "sis.sync.conflict.created",
] as const;
export type WebhookEventType = (typeof WEBHOOK_EVENTS)[number];
export type WebhookDeliveryStatus = "pending" | "in_flight" | "succeeded" | "failed" | "dead_letter";

export interface WebhookScope { universityId?: number; facultyId?: number; }
export interface WebhookEndpoint {
  id: number; name: string; url: string; universityId: number | null; facultyId: number | null;
  active: boolean; subscriptions: string[]; createdBy: number; createdAt: Date; updatedAt: Date;
}
export interface WebhookDelivery {
  id: number; endpointId: number; eventId: string; eventType: string; status: WebhookDeliveryStatus;
  attemptCount: number; nextAttemptAt: Date; lastStatusCode: number | null; lastError: string | null;
  deliveredAt: Date | null; createdAt: Date; updatedAt: Date;
}
export interface WebhookCreated extends WebhookEndpoint { secret: string; }
export interface WebhookCreateInput { name: string; url: string; events: WebhookEventType[]; active?: boolean; }
export interface WebhookPatchInput { name?: string; url?: string; active?: boolean; }
export interface WebhookOutboxInput {
  eventType: WebhookEventType; aggregateType: string; aggregateId?: string;
  universityId?: number | null; facultyId?: number | null; payload: Record<string, unknown>;
}
