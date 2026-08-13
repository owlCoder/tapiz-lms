import { z } from "zod";

const dateTime = z.string().datetime({ offset: true });
const connector = z.object({ id: z.number().int().positive(), facultyId: z.number().int().positive(), name: z.string(), provider: z.enum(["csv", "generic_rest"]), baseUrl: z.string().nullable(), endpointPath: z.string(), fieldMapping: z.record(z.string(), z.string()), schedule: z.string().nullable(), isActive: z.boolean(), cursor: z.string().nullable(), lastTestAt: dateTime.nullable(), lastRunAt: dateTime.nullable(), lastError: z.string().nullable(), createdBy: z.number().int().positive(), createdAt: dateTime, updatedAt: dateTime });
const mapping = z.object({ id: z.number().int().positive(), connectorId: z.number().int().positive(), entityType: z.enum(["student", "subject"]), externalId: z.string(), localId: z.number().int().positive(), lastSeenAt: dateTime.nullable(), createdAt: dateTime, updatedAt: dateTime });
const run = z.object({ id: z.number().int().positive(), connectorId: z.number().int().positive(), triggeredBy: z.number().int().positive().nullable(), mode: z.enum(["preview", "apply"]), status: z.enum(["queued", "running", "completed", "partial", "failed"]), cursorBefore: z.string().nullable(), cursorAfter: z.string().nullable(), counts: z.record(z.string(), z.number().int().nonnegative()), startedAt: dateTime.nullable(), completedAt: dateTime.nullable(), error: z.string().nullable(), createdAt: dateTime });
const item = z.object({ id: z.number().int().positive(), runId: z.number().int().positive(), entityType: z.enum(["student", "enrollment"]), externalId: z.string(), action: z.enum(["create", "update", "enroll", "skip", "conflict", "error"]), localId: z.number().int().positive().nullable(), details: z.record(z.string(), z.unknown()), error: z.string().nullable(), createdAt: dateTime });
const conflict = z.object({ id: z.number().int().positive(), connectorId: z.number().int().positive(), runId: z.number().int().positive().nullable(), entityType: z.enum(["student", "enrollment"]), externalId: z.string(), localId: z.number().int().positive().nullable(), reason: z.string(), incoming: z.record(z.string(), z.unknown()), current: z.record(z.string(), z.unknown()).nullable(), status: z.enum(["open", "resolved", "ignored"]), resolvedBy: z.number().int().positive().nullable(), resolvedAt: dateTime.nullable(), createdAt: dateTime });
export const sisConnectorSchema = connector;
export const sisConnectorListSchema = z.array(connector);
export const sisConnectionTestSchema = z.object({ ok: z.literal(true), studentCount: z.number().int().nonnegative(), cursor: z.string().nullable() });
export const sisPreviewSchema = z.object({ connectorId: z.number().int().positive(), cursorAfter: z.string().nullable(), counts: z.record(z.string(), z.number().int().nonnegative()), items: z.array(z.object({ entityType: z.enum(["student", "enrollment"]), externalId: z.string(), action: z.string(), details: z.record(z.string(), z.unknown()), error: z.string().optional() })) });
export const sisMappingListSchema = z.array(mapping);
export const sisRunListSchema = z.array(run);
export const sisRunDetailsSchema = z.object({ run, items: z.array(item) });
export const sisConflictListSchema = z.array(conflict);
export const sisDeletedSchema = z.object({ deleted: z.boolean() });
