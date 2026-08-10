import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import type { SisConnector, SisExternalMapping, SisSyncConflict, SisSyncItem, SisSyncRun } from "../../../Domain/models/SisSync";
import type { ISisSyncRepository, SisConnectorInput, SisConnectorPatch } from "../../../Domain/repositories/sisSync/ISisSyncRepository";
import { MessageCode } from "../../../shared/errorCode";
import type { Result } from "../../../shared/result";
import { repoTry } from "../repoTry";

const date = (value: unknown): Date | null => value == null ? null : new Date(String(value));
const json = (value: unknown): Record<string, unknown> => (value && typeof value === "object" ? value : {}) as Record<string, unknown>;

function connector(row: Record<string, unknown>): SisConnector {
  return {
    id: Number(row.id), facultyId: Number(row.faculty_id), name: String(row.name), provider: row.provider as SisConnector["provider"],
    baseUrl: row.base_url == null ? null : String(row.base_url), endpointPath: String(row.endpoint_path ?? "/students"),
    fieldMapping: json(row.field_mapping) as Record<string, string>, schedule: row.schedule == null ? null : String(row.schedule),
    isActive: Boolean(row.is_active), cursor: row.cursor == null ? null : String(row.cursor), lastTestAt: date(row.last_test_at),
    lastRunAt: date(row.last_run_at), lastError: row.last_error == null ? null : String(row.last_error), createdBy: Number(row.created_by),
    createdAt: date(row.created_at) ?? new Date(0), updatedAt: date(row.updated_at) ?? new Date(0),
    credentialsCiphertext: row.credentials_ciphertext == null ? null : String(row.credentials_ciphertext),
  };
}

function mapping(row: Record<string, unknown>): SisExternalMapping {
  return { id: Number(row.id), connectorId: Number(row.connector_id), entityType: row.entity_type as SisExternalMapping["entityType"], externalId: String(row.external_id), localId: Number(row.local_id), lastSeenAt: date(row.last_seen_at), createdAt: date(row.created_at) ?? new Date(0), updatedAt: date(row.updated_at) ?? new Date(0) };
}

function run(row: Record<string, unknown>): SisSyncRun {
  return { id: Number(row.id), connectorId: Number(row.connector_id), triggeredBy: row.triggered_by == null ? null : Number(row.triggered_by), mode: row.mode as SisSyncRun["mode"], status: row.status as SisSyncRun["status"], cursorBefore: row.cursor_before == null ? null : String(row.cursor_before), cursorAfter: row.cursor_after == null ? null : String(row.cursor_after), counts: json(row.counts) as Record<string, number>, startedAt: date(row.started_at), completedAt: date(row.completed_at), error: row.error == null ? null : String(row.error), createdAt: date(row.created_at) ?? new Date(0) };
}

function item(row: Record<string, unknown>): SisSyncItem {
  return { id: Number(row.id), runId: Number(row.run_id), entityType: row.entity_type as SisSyncItem["entityType"], externalId: String(row.external_id), action: row.action as SisSyncItem["action"], localId: row.local_id == null ? null : Number(row.local_id), details: json(row.details), error: row.error == null ? null : String(row.error), createdAt: date(row.created_at) ?? new Date(0) };
}

function conflict(row: Record<string, unknown>): SisSyncConflict {
  return { id: Number(row.id), connectorId: Number(row.connector_id), runId: row.run_id == null ? null : Number(row.run_id), entityType: row.entity_type as SisSyncConflict["entityType"], externalId: String(row.external_id), localId: row.local_id == null ? null : Number(row.local_id), reason: String(row.reason), incoming: json(row.incoming), current: row.current == null ? null : json(row.current), status: row.status as SisSyncConflict["status"], resolvedBy: row.resolved_by == null ? null : Number(row.resolved_by), resolvedAt: date(row.resolved_at), createdAt: date(row.created_at) ?? new Date(0) };
}

export class SisSyncRepository implements ISisSyncRepository {
  constructor(private readonly db: Db) {}

  listConnectors(facultyId: number): Promise<Result<SisConnector[]>> { return repoTry("SisSyncRepository.listConnectors", MessageCode.INTERNAL_ERROR, async () => (await this.db.execute(sql`SELECT * FROM sis_connectors WHERE faculty_id = ${facultyId} ORDER BY name`)).rows.map((r) => connector(r as Record<string, unknown>))); }
  getConnector(id: number, facultyId: number): Promise<Result<SisConnector | null>> { return repoTry("SisSyncRepository.getConnector", MessageCode.INTERNAL_ERROR, async () => { const result = await this.db.execute(sql`SELECT * FROM sis_connectors WHERE id = ${id} AND faculty_id = ${facultyId} LIMIT 1`); return result.rows[0] ? connector(result.rows[0] as Record<string, unknown>) : null; }); }

  createConnector(input: SisConnectorInput): Promise<Result<SisConnector>> {
    return repoTry("SisSyncRepository.createConnector", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db.execute(sql`INSERT INTO sis_connectors (faculty_id, name, provider, base_url, endpoint_path, field_mapping, schedule, credentials_ciphertext, created_by) VALUES (${input.facultyId}, ${input.name}, ${input.provider}, ${input.baseUrl ?? null}, ${input.endpointPath ?? "/students"}, ${JSON.stringify(input.fieldMapping ?? {})}::jsonb, ${input.schedule ?? null}, ${input.credentialsCiphertext ?? null}, ${input.createdBy}) RETURNING *`);
      return connector(result.rows[0] as Record<string, unknown>);
    });
  }

  updateConnector(id: number, facultyId: number, patch: SisConnectorPatch): Promise<Result<SisConnector | null>> {
    return repoTry("SisSyncRepository.updateConnector", MessageCode.INTERNAL_ERROR, async () => {
      const sets = [sql`updated_at = NOW()`];
      if (patch.name !== undefined) sets.push(sql`name = ${patch.name}`);
      if (patch.provider !== undefined) sets.push(sql`provider = ${patch.provider}`);
      if (patch.baseUrl !== undefined) sets.push(sql`base_url = ${patch.baseUrl}`);
      if (patch.endpointPath !== undefined) sets.push(sql`endpoint_path = ${patch.endpointPath}`);
      if (patch.fieldMapping !== undefined) sets.push(sql`field_mapping = ${JSON.stringify(patch.fieldMapping)}::jsonb`);
      if (patch.schedule !== undefined) sets.push(sql`schedule = ${patch.schedule}`);
      if (patch.credentialsCiphertext !== undefined) sets.push(sql`credentials_ciphertext = ${patch.credentialsCiphertext}`);
      if (patch.isActive !== undefined) sets.push(sql`is_active = ${patch.isActive}`);
      const result = await this.db.execute(sql`UPDATE sis_connectors SET ${sql.join(sets, sql`, `)} WHERE id = ${id} AND faculty_id = ${facultyId} RETURNING *`);
      return result.rows[0] ? connector(result.rows[0] as Record<string, unknown>) : null;
    });
  }

  deleteConnector(id: number, facultyId: number): Promise<Result<boolean>> { return repoTry("SisSyncRepository.deleteConnector", MessageCode.INTERNAL_ERROR, async () => { const result = await this.db.execute(sql`UPDATE sis_connectors SET is_active = FALSE, updated_at = NOW() WHERE id = ${id} AND faculty_id = ${facultyId} AND is_active = TRUE`); return (result.rowCount ?? 0) > 0; }); }
  markTested(id: number, facultyId: number, error: string | null): Promise<Result<void>> { return repoTry("SisSyncRepository.markTested", MessageCode.INTERNAL_ERROR, async () => { await this.db.execute(sql`UPDATE sis_connectors SET last_test_at = NOW(), last_error = ${error}, updated_at = NOW() WHERE id = ${id} AND faculty_id = ${facultyId}`); }); }
  markRun(id: number, facultyId: number, cursor: string | null, error: string | null): Promise<Result<void>> { return repoTry("SisSyncRepository.markRun", MessageCode.INTERNAL_ERROR, async () => { await this.db.execute(sql`UPDATE sis_connectors SET last_run_at = NOW(), cursor = COALESCE(${cursor}, cursor), last_error = ${error}, updated_at = NOW() WHERE id = ${id} AND faculty_id = ${facultyId}`); }); }

  listMappings(connectorId: number): Promise<Result<SisExternalMapping[]>> { return repoTry("SisSyncRepository.listMappings", MessageCode.INTERNAL_ERROR, async () => (await this.db.execute(sql`SELECT * FROM sis_entity_mappings WHERE connector_id = ${connectorId} ORDER BY entity_type, external_id`)).rows.map((r) => mapping(r as Record<string, unknown>))); }
  findMapping(connectorId: number, entityType: "student" | "subject", externalId: string): Promise<Result<SisExternalMapping | null>> { return repoTry("SisSyncRepository.findMapping", MessageCode.INTERNAL_ERROR, async () => { const result = await this.db.execute(sql`SELECT * FROM sis_entity_mappings WHERE connector_id = ${connectorId} AND entity_type = ${entityType} AND external_id = ${externalId} LIMIT 1`); return result.rows[0] ? mapping(result.rows[0] as Record<string, unknown>) : null; }); }
  upsertMapping(connectorId: number, entityType: "student" | "subject", externalId: string, localId: number): Promise<Result<SisExternalMapping>> { return repoTry("SisSyncRepository.upsertMapping", MessageCode.INTERNAL_ERROR, async () => { const result = await this.db.execute(sql`INSERT INTO sis_entity_mappings (connector_id, entity_type, external_id, local_id, last_seen_at) VALUES (${connectorId}, ${entityType}, ${externalId}, ${localId}, NOW()) ON CONFLICT (connector_id, entity_type, external_id) DO UPDATE SET local_id = EXCLUDED.local_id, last_seen_at = NOW(), updated_at = NOW() RETURNING *`); return mapping(result.rows[0] as Record<string, unknown>); }); }
  touchMapping(id: number): Promise<Result<void>> { return repoTry("SisSyncRepository.touchMapping", MessageCode.INTERNAL_ERROR, async () => { await this.db.execute(sql`UPDATE sis_entity_mappings SET last_seen_at = NOW(), updated_at = NOW() WHERE id = ${id}`); }); }

  createRun(input: { connectorId: number; triggeredBy: number | null; mode: "preview" | "apply"; cursorBefore: string | null }): Promise<Result<SisSyncRun>> { return repoTry("SisSyncRepository.createRun", MessageCode.INTERNAL_ERROR, async () => { const result = await this.db.execute(sql`INSERT INTO sis_sync_runs (connector_id, triggered_by, mode, status, cursor_before, started_at) VALUES (${input.connectorId}, ${input.triggeredBy}, ${input.mode}, 'running', ${input.cursorBefore}, NOW()) RETURNING *`); return run(result.rows[0] as Record<string, unknown>); }); }
  updateRun(id: number, patch: Partial<Pick<SisSyncRun, "status" | "cursorAfter" | "counts" | "startedAt" | "completedAt" | "error">>): Promise<Result<SisSyncRun | null>> { return repoTry("SisSyncRepository.updateRun", MessageCode.INTERNAL_ERROR, async () => { const sets = [sql`updated_at = NOW()`]; if (patch.status !== undefined) sets.push(sql`status = ${patch.status}`); if (patch.cursorAfter !== undefined) sets.push(sql`cursor_after = ${patch.cursorAfter}`); if (patch.counts !== undefined) sets.push(sql`counts = ${JSON.stringify(patch.counts)}::jsonb`); if (patch.startedAt !== undefined) sets.push(sql`started_at = ${patch.startedAt}`); if (patch.completedAt !== undefined) sets.push(sql`completed_at = ${patch.completedAt}`); if (patch.error !== undefined) sets.push(sql`error = ${patch.error}`); const result = await this.db.execute(sql`UPDATE sis_sync_runs SET ${sql.join(sets, sql`, `)} WHERE id = ${id} RETURNING *`); return result.rows[0] ? run(result.rows[0] as Record<string, unknown>) : null; }); }
  listRuns(connectorId: number, limit: number): Promise<Result<SisSyncRun[]>> { return repoTry("SisSyncRepository.listRuns", MessageCode.INTERNAL_ERROR, async () => (await this.db.execute(sql`SELECT * FROM sis_sync_runs WHERE connector_id = ${connectorId} ORDER BY created_at DESC LIMIT ${limit}`)).rows.map((r) => run(r as Record<string, unknown>))); }
  getRun(id: number, connectorId: number): Promise<Result<SisSyncRun | null>> { return repoTry("SisSyncRepository.getRun", MessageCode.INTERNAL_ERROR, async () => { const result = await this.db.execute(sql`SELECT * FROM sis_sync_runs WHERE id = ${id} AND connector_id = ${connectorId} LIMIT 1`); return result.rows[0] ? run(result.rows[0] as Record<string, unknown>) : null; }); }
  insertItems(items: Array<Omit<SisSyncItem, "id" | "createdAt">>): Promise<Result<SisSyncItem[]>> { return repoTry("SisSyncRepository.insertItems", MessageCode.INTERNAL_ERROR, async () => { if (items.length === 0) return []; const values = sql.join(items.map((i) => sql`(${i.runId}, ${i.entityType}, ${i.externalId}, ${i.action}, ${i.localId}, ${JSON.stringify(i.details)}::jsonb, ${i.error})`), sql`, `); const result = await this.db.execute(sql`INSERT INTO sis_sync_items (run_id, entity_type, external_id, action, local_id, details, error) VALUES ${values} RETURNING *`); return result.rows.map((r) => item(r as Record<string, unknown>)); }); }
  listItems(runId: number): Promise<Result<SisSyncItem[]>> { return repoTry("SisSyncRepository.listItems", MessageCode.INTERNAL_ERROR, async () => (await this.db.execute(sql`SELECT * FROM sis_sync_items WHERE run_id = ${runId} ORDER BY id`)).rows.map((r) => item(r as Record<string, unknown>))); }

  createConflict(input: Omit<SisSyncConflict, "id" | "createdAt" | "status" | "resolvedBy" | "resolvedAt">): Promise<Result<SisSyncConflict>> { return repoTry("SisSyncRepository.createConflict", MessageCode.INTERNAL_ERROR, async () => { const result = await this.db.execute(sql`INSERT INTO sis_sync_conflicts (connector_id, run_id, entity_type, external_id, local_id, reason, incoming, current) VALUES (${input.connectorId}, ${input.runId}, ${input.entityType}, ${input.externalId}, ${input.localId}, ${input.reason}, ${JSON.stringify(input.incoming)}::jsonb, ${input.current == null ? null : JSON.stringify(input.current)}::jsonb) RETURNING *`); return conflict(result.rows[0] as Record<string, unknown>); }); }
  listConflicts(connectorId: number, status?: "open" | "resolved" | "ignored"): Promise<Result<SisSyncConflict[]>> { return repoTry("SisSyncRepository.listConflicts", MessageCode.INTERNAL_ERROR, async () => { const result = status ? await this.db.execute(sql`SELECT * FROM sis_sync_conflicts WHERE connector_id = ${connectorId} AND status = ${status} ORDER BY created_at DESC`) : await this.db.execute(sql`SELECT * FROM sis_sync_conflicts WHERE connector_id = ${connectorId} ORDER BY created_at DESC`); return result.rows.map((r) => conflict(r as Record<string, unknown>)); }); }
  resolveConflict(id: number, connectorId: number, status: "resolved" | "ignored", actorId: number): Promise<Result<SisSyncConflict | null>> { return repoTry("SisSyncRepository.resolveConflict", MessageCode.INTERNAL_ERROR, async () => { const result = await this.db.execute(sql`UPDATE sis_sync_conflicts SET status = ${status}, resolved_by = ${actorId}, resolved_at = NOW() WHERE id = ${id} AND connector_id = ${connectorId} AND status = 'open' RETURNING *`); return result.rows[0] ? conflict(result.rows[0] as Record<string, unknown>) : null; }); }
}
