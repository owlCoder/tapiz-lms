import { and, desc, eq, inArray } from "drizzle-orm";
import type { Db } from "../../db/index";
import { sisConnectors, sisEntityMappings, sisSyncConflicts, sisSyncItems, sisSyncRuns } from "../../db/schema";
import type { SisConnector, SisExternalMapping, SisSyncConflict, SisSyncItem, SisSyncRun } from "../../../Domain/models/SisSync";
import type { ISisSyncRepository, SisConnectorInput, SisConnectorPatch } from "../../../Domain/repositories/sisSync/ISisSyncRepository";
import { MessageCode } from "../../../shared/errorCode";
import type { Result } from "../../../shared/result";
import { repoTry } from "../repoTry";
import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";
import { mysqlDateOrNull } from "../shared/mysqlDates";

const date = (value: unknown): Date | null => value == null ? null : mysqlDateOrNull(value as Date | string);
const json = (value: unknown): Record<string, unknown> => {
  if (typeof value === "string") { try { return JSON.parse(value) as Record<string, unknown>; } catch { return {}; } }
  return value && typeof value === "object" ? value as Record<string, unknown> : {};
};
const value = (row: Record<string, unknown>, snake: string, camel: string): unknown => row[camel] ?? row[snake];

function connector(row: Record<string, unknown>): SisConnector {
  return {
    id: Number(row.id), facultyId: Number(value(row, "faculty_id", "facultyId")), name: String(row.name), provider: row.provider as SisConnector["provider"],
    baseUrl: value(row, "base_url", "baseUrl") == null ? null : String(value(row, "base_url", "baseUrl")), endpointPath: String(value(row, "endpoint_path", "endpointPath") ?? "/students"),
    fieldMapping: json(value(row, "field_mapping", "fieldMapping")) as Record<string, string>, schedule: row.schedule == null ? null : String(row.schedule),
    isActive: Boolean(value(row, "is_active", "isActive")), cursor: row.cursor == null ? null : String(row.cursor), lastTestAt: date(value(row, "last_test_at", "lastTestAt")),
    lastRunAt: date(value(row, "last_run_at", "lastRunAt")), lastError: value(row, "last_error", "lastError") == null ? null : String(value(row, "last_error", "lastError")), createdBy: Number(value(row, "created_by", "createdBy")),
    createdAt: date(value(row, "created_at", "createdAt")) ?? new Date(0), updatedAt: date(value(row, "updated_at", "updatedAt")) ?? new Date(0),
    credentialsCiphertext: value(row, "credentials_ciphertext", "credentialsCiphertext") == null ? null : String(value(row, "credentials_ciphertext", "credentialsCiphertext")),
  };
}

function mapping(row: Record<string, unknown>): SisExternalMapping {
  return { id: Number(row.id), connectorId: Number(value(row, "connector_id", "connectorId")), entityType: value(row, "entity_type", "entityType") as SisExternalMapping["entityType"], externalId: String(value(row, "external_id", "externalId")), localId: Number(value(row, "local_id", "localId")), lastSeenAt: date(value(row, "last_seen_at", "lastSeenAt")), createdAt: date(value(row, "created_at", "createdAt")) ?? new Date(0), updatedAt: date(value(row, "updated_at", "updatedAt")) ?? new Date(0) };
}

function run(row: Record<string, unknown>): SisSyncRun {
  return { id: Number(row.id), connectorId: Number(value(row, "connector_id", "connectorId")), triggeredBy: value(row, "triggered_by", "triggeredBy") == null ? null : Number(value(row, "triggered_by", "triggeredBy")), mode: row.mode as SisSyncRun["mode"], status: row.status as SisSyncRun["status"], cursorBefore: value(row, "cursor_before", "cursorBefore") == null ? null : String(value(row, "cursor_before", "cursorBefore")), cursorAfter: value(row, "cursor_after", "cursorAfter") == null ? null : String(value(row, "cursor_after", "cursorAfter")), counts: json(row.counts) as Record<string, number>, startedAt: date(value(row, "started_at", "startedAt")), completedAt: date(value(row, "completed_at", "completedAt")), error: row.error == null ? null : String(row.error), createdAt: date(value(row, "created_at", "createdAt")) ?? new Date(0) };
}

function item(row: Record<string, unknown>): SisSyncItem {
  return { id: Number(row.id), runId: Number(value(row, "run_id", "runId")), entityType: value(row, "entity_type", "entityType") as SisSyncItem["entityType"], externalId: String(value(row, "external_id", "externalId")), action: row.action as SisSyncItem["action"], localId: value(row, "local_id", "localId") == null ? null : Number(value(row, "local_id", "localId")), details: json(row.details), error: row.error == null ? null : String(row.error), createdAt: date(value(row, "created_at", "createdAt")) ?? new Date(0) };
}

function conflict(row: Record<string, unknown>): SisSyncConflict {
  return { id: Number(row.id), connectorId: Number(value(row, "connector_id", "connectorId")), runId: value(row, "run_id", "runId") == null ? null : Number(value(row, "run_id", "runId")), entityType: value(row, "entity_type", "entityType") as SisSyncConflict["entityType"], externalId: String(value(row, "external_id", "externalId")), localId: value(row, "local_id", "localId") == null ? null : Number(value(row, "local_id", "localId")), reason: String(row.reason), incoming: json(row.incoming), current: row.current == null ? null : json(row.current), status: row.status as SisSyncConflict["status"], resolvedBy: value(row, "resolved_by", "resolvedBy") == null ? null : Number(value(row, "resolved_by", "resolvedBy")), resolvedAt: date(value(row, "resolved_at", "resolvedAt")), createdAt: date(value(row, "created_at", "createdAt")) ?? new Date(0) };
}

export class SisSyncRepository implements ISisSyncRepository {
  constructor(private readonly db: Db) {}

  listConnectors(facultyId: number): Promise<Result<SisConnector[]>> { return repoTry("SisSyncRepository.listConnectors", MessageCode.INTERNAL_ERROR, async () => (await this.db.select().from(sisConnectors).where(eq(sisConnectors.facultyId, facultyId)).orderBy(sisConnectors.name)).map((r) => connector(r as unknown as Record<string, unknown>))); }
  getConnector(id: number, facultyId: number): Promise<Result<SisConnector | null>> { return repoTry("SisSyncRepository.getConnector", MessageCode.INTERNAL_ERROR, async () => { const [r] = await this.db.select().from(sisConnectors).where(and(eq(sisConnectors.id, id), eq(sisConnectors.facultyId, facultyId))).limit(1); return r ? connector(r as unknown as Record<string, unknown>) : null; }); }

  createConnector(input: SisConnectorInput): Promise<Result<SisConnector>> {
    return repoTry("SisSyncRepository.createConnector", MessageCode.INTERNAL_ERROR, async () => connector(await insertAndReturn(this.db, sisConnectors, { facultyId: input.facultyId, name: input.name, provider: input.provider, baseUrl: input.baseUrl ?? null, endpointPath: input.endpointPath ?? "/students", fieldMapping: input.fieldMapping ?? {}, schedule: input.schedule ?? null, credentialsCiphertext: input.credentialsCiphertext ?? null, createdBy: input.createdBy }) as unknown as Record<string, unknown>));
  }

  updateConnector(id: number, facultyId: number, patch: SisConnectorPatch): Promise<Result<SisConnector | null>> {
    return repoTry("SisSyncRepository.updateConnector", MessageCode.INTERNAL_ERROR, async () => {
      const updates: Partial<typeof sisConnectors.$inferInsert> = { updatedAt: new Date() };
      if (patch.name !== undefined) updates.name = patch.name;
      if (patch.provider !== undefined) updates.provider = patch.provider;
      if (patch.baseUrl !== undefined) updates.baseUrl = patch.baseUrl;
      if (patch.endpointPath !== undefined) updates.endpointPath = patch.endpointPath;
      if (patch.fieldMapping !== undefined) updates.fieldMapping = patch.fieldMapping;
      if (patch.schedule !== undefined) updates.schedule = patch.schedule;
      if (patch.credentialsCiphertext !== undefined) updates.credentialsCiphertext = patch.credentialsCiphertext;
      if (patch.isActive !== undefined) updates.isActive = patch.isActive;
      const [r] = await updateAndReturn(this.db, sisConnectors, updates, and(eq(sisConnectors.id, id), eq(sisConnectors.facultyId, facultyId))!);
      return r ? connector(r as unknown as Record<string, unknown>) : null;
    });
  }

  deleteConnector(id: number, facultyId: number): Promise<Result<boolean>> { return repoTry("SisSyncRepository.deleteConnector", MessageCode.INTERNAL_ERROR, async () => (await updateAndReturn(this.db, sisConnectors, { isActive: false, updatedAt: new Date() }, and(eq(sisConnectors.id, id), eq(sisConnectors.facultyId, facultyId), eq(sisConnectors.isActive, true))!)).length > 0); }
  markTested(id: number, facultyId: number, error: string | null): Promise<Result<void>> { return repoTry("SisSyncRepository.markTested", MessageCode.INTERNAL_ERROR, async () => { await this.db.update(sisConnectors).set({ lastTestAt: new Date(), lastError: error, updatedAt: new Date() }).where(and(eq(sisConnectors.id, id), eq(sisConnectors.facultyId, facultyId))); }); }
  markRun(id: number, facultyId: number, cursor: string | null, error: string | null): Promise<Result<void>> { return repoTry("SisSyncRepository.markRun", MessageCode.INTERNAL_ERROR, async () => { await this.db.update(sisConnectors).set({ lastRunAt: new Date(), cursor: cursor ?? undefined, lastError: error, updatedAt: new Date() }).where(and(eq(sisConnectors.id, id), eq(sisConnectors.facultyId, facultyId))); }); }

  listMappings(connectorId: number): Promise<Result<SisExternalMapping[]>> { return repoTry("SisSyncRepository.listMappings", MessageCode.INTERNAL_ERROR, async () => (await this.db.select().from(sisEntityMappings).where(eq(sisEntityMappings.connectorId, connectorId)).orderBy(sisEntityMappings.entityType, sisEntityMappings.externalId)).map((r) => mapping(r as unknown as Record<string, unknown>))); }
  findMapping(connectorId: number, entityType: "student" | "subject", externalId: string): Promise<Result<SisExternalMapping | null>> { return repoTry("SisSyncRepository.findMapping", MessageCode.INTERNAL_ERROR, async () => { const [r] = await this.db.select().from(sisEntityMappings).where(and(eq(sisEntityMappings.connectorId, connectorId), eq(sisEntityMappings.entityType, entityType), eq(sisEntityMappings.externalId, externalId))).limit(1); return r ? mapping(r as unknown as Record<string, unknown>) : null; }); }
  upsertMapping(connectorId: number, entityType: "student" | "subject", externalId: string, localId: number): Promise<Result<SisExternalMapping>> { return repoTry("SisSyncRepository.upsertMapping", MessageCode.INTERNAL_ERROR, async () => { const now = new Date(); await this.db.insert(sisEntityMappings).values({ connectorId, entityType, externalId, localId, lastSeenAt: now }).onDuplicateKeyUpdate({ set: { localId, lastSeenAt: now, updatedAt: now } }); const [r] = await this.db.select().from(sisEntityMappings).where(and(eq(sisEntityMappings.connectorId, connectorId), eq(sisEntityMappings.entityType, entityType), eq(sisEntityMappings.externalId, externalId))).limit(1); if (!r) throw new Error("Upserted SIS mapping could not be read"); return mapping(r as unknown as Record<string, unknown>); }); }
  touchMapping(id: number): Promise<Result<void>> { return repoTry("SisSyncRepository.touchMapping", MessageCode.INTERNAL_ERROR, async () => { const now = new Date(); await this.db.update(sisEntityMappings).set({ lastSeenAt: now, updatedAt: now }).where(eq(sisEntityMappings.id, id)); }); }

  createRun(input: { connectorId: number; triggeredBy: number | null; mode: "preview" | "apply"; cursorBefore: string | null }): Promise<Result<SisSyncRun>> { return repoTry("SisSyncRepository.createRun", MessageCode.INTERNAL_ERROR, async () => run(await insertAndReturn(this.db, sisSyncRuns, { connectorId: input.connectorId, triggeredBy: input.triggeredBy, mode: input.mode, status: "running", cursorBefore: input.cursorBefore, startedAt: new Date() }) as unknown as Record<string, unknown>)); }
  updateRun(id: number, patch: Partial<Pick<SisSyncRun, "status" | "cursorAfter" | "counts" | "startedAt" | "completedAt" | "error">>): Promise<Result<SisSyncRun | null>> { return repoTry("SisSyncRepository.updateRun", MessageCode.INTERNAL_ERROR, async () => { const updates: Partial<typeof sisSyncRuns.$inferInsert> = { updatedAt: new Date() }; if (patch.status !== undefined) updates.status = patch.status; if (patch.cursorAfter !== undefined) updates.cursorAfter = patch.cursorAfter; if (patch.counts !== undefined) updates.counts = patch.counts; if (patch.startedAt !== undefined) updates.startedAt = patch.startedAt; if (patch.completedAt !== undefined) updates.completedAt = patch.completedAt; if (patch.error !== undefined) updates.error = patch.error; const [r] = await updateAndReturn(this.db, sisSyncRuns, updates, eq(sisSyncRuns.id, id)); return r ? run(r as unknown as Record<string, unknown>) : null; }); }
  listRuns(connectorId: number, limit: number): Promise<Result<SisSyncRun[]>> { return repoTry("SisSyncRepository.listRuns", MessageCode.INTERNAL_ERROR, async () => (await this.db.select().from(sisSyncRuns).where(eq(sisSyncRuns.connectorId, connectorId)).orderBy(desc(sisSyncRuns.createdAt)).limit(limit)).map((r) => run(r as unknown as Record<string, unknown>))); }
  getRun(id: number, connectorId: number): Promise<Result<SisSyncRun | null>> { return repoTry("SisSyncRepository.getRun", MessageCode.INTERNAL_ERROR, async () => { const [r] = await this.db.select().from(sisSyncRuns).where(and(eq(sisSyncRuns.id, id), eq(sisSyncRuns.connectorId, connectorId))).limit(1); return r ? run(r as unknown as Record<string, unknown>) : null; }); }
  insertItems(items: Array<Omit<SisSyncItem, "id" | "createdAt">>): Promise<Result<SisSyncItem[]>> {
    return repoTry("SisSyncRepository.insertItems", MessageCode.INTERNAL_ERROR, async () => {
      if (!items.length) return [];
      return this.db.transaction(async (tx) => {
        // Capture each actual ID in input order; a multi-row INSERT cannot safely derive later IDs
        // from insertId + offset because auto-increment gaps and triggers are possible.
        const idList: number[] = [];
        for (const entry of items) {
          const inserted = await tx.insert(sisSyncItems).values({ runId: entry.runId, entityType: entry.entityType, externalId: entry.externalId, action: entry.action, localId: entry.localId, details: entry.details, error: entry.error }).$returningId();
          idList.push(inserted[0]!.id);
        }
        const rows = await tx.select().from(sisSyncItems).where(inArray(sisSyncItems.id, idList));
        const byId = new Map(rows.map((r) => [r.id, item(r as unknown as Record<string, unknown>)]));
        return idList.map((id) => byId.get(id)!).filter(Boolean);
      });
    });
  }
  listItems(runId: number): Promise<Result<SisSyncItem[]>> { return repoTry("SisSyncRepository.listItems", MessageCode.INTERNAL_ERROR, async () => (await this.db.select().from(sisSyncItems).where(eq(sisSyncItems.runId, runId)).orderBy(sisSyncItems.id)).map((r) => item(r as unknown as Record<string, unknown>))); }

  createConflict(input: Omit<SisSyncConflict, "id" | "createdAt" | "status" | "resolvedBy" | "resolvedAt">): Promise<Result<SisSyncConflict>> { return repoTry("SisSyncRepository.createConflict", MessageCode.INTERNAL_ERROR, async () => conflict(await insertAndReturn(this.db, sisSyncConflicts, { connectorId: input.connectorId, runId: input.runId, entityType: input.entityType, externalId: input.externalId, localId: input.localId, reason: input.reason, incoming: input.incoming, current: input.current }) as unknown as Record<string, unknown>)); }
  listConflicts(connectorId: number, status?: "open" | "resolved" | "ignored"): Promise<Result<SisSyncConflict[]>> { return repoTry("SisSyncRepository.listConflicts", MessageCode.INTERNAL_ERROR, async () => (await this.db.select().from(sisSyncConflicts).where(status ? and(eq(sisSyncConflicts.connectorId, connectorId), eq(sisSyncConflicts.status, status)) : eq(sisSyncConflicts.connectorId, connectorId)).orderBy(desc(sisSyncConflicts.createdAt))).map((r) => conflict(r as unknown as Record<string, unknown>))); }
  resolveConflict(id: number, connectorId: number, status: "resolved" | "ignored", actorId: number): Promise<Result<SisSyncConflict | null>> { return repoTry("SisSyncRepository.resolveConflict", MessageCode.INTERNAL_ERROR, async () => { const [r] = await updateAndReturn(this.db, sisSyncConflicts, { status, resolvedBy: actorId, resolvedAt: new Date() }, and(eq(sisSyncConflicts.id, id), eq(sisSyncConflicts.connectorId, connectorId), eq(sisSyncConflicts.status, "open"))!); return r ? conflict(r as unknown as Record<string, unknown>) : null; }); }
}
