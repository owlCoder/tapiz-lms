import { and, desc, eq, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { dataQualityExceptions } from "../../db/schema/dataQuality.schema";
import { dataQualityRemediationItems, dataQualityRemediationRuns } from "../../db/schema/dataQualityRemediation.schema";
import type { IDataQualityRemediationRepository } from "../../../Domain/repositories/dataQuality/IDataQualityRemediationRepository";
import type { DataQualityException, DataQualityScope } from "../../../Domain/models/DataQuality";
import type { DataQualityRemediationAction, DataQualityRemediationDetails, DataQualityRemediationItem, DataQualityRemediationRun, RemediationPreview, RemediationSnapshot } from "../../../Domain/models/DataQualityRemediation";
import { DATA_QUALITY_REMEDIATION_ACTIONS, remediationPreconditionHash } from "../../../Domain/models/DataQualityRemediation";
import { MessageCode } from "../../../shared/errorCode";
import { ErrCode, type Result } from "../../../shared/result";
import { repoTry } from "../repoTry";

function scopeConditions(scope: DataQualityScope) {
  const conditions = [];
  if (scope.universityId !== undefined) conditions.push(eq(dataQualityRemediationRuns.universityId, scope.universityId));
  if (scope.facultyId !== undefined) conditions.push(eq(dataQualityRemediationRuns.facultyId, scope.facultyId));
  return conditions;
}

function exceptionScopeConditions(scope: DataQualityScope) {
  const conditions = [];
  if (scope.universityId !== undefined) conditions.push(eq(dataQualityExceptions.universityId, scope.universityId));
  if (scope.facultyId !== undefined) conditions.push(eq(dataQualityExceptions.facultyId, scope.facultyId));
  return conditions;
}

function runModel(row: typeof dataQualityRemediationRuns.$inferSelect): DataQualityRemediationRun {
  return {
    id: row.id, universityId: row.universityId, facultyId: row.facultyId, createdBy: row.createdBy,
    approvedBy: row.approvedBy, actionCode: actionModel(row.actionCode), ruleVersion: row.ruleVersion,
    status: row.status as DataQualityRemediationRun["status"], itemCount: row.itemCount,
    successCount: row.successCount, failureCount: row.failureCount, createdAt: row.createdAt,
    approvedAt: row.approvedAt, completedAt: row.completedAt, errorCode: row.errorCode, idempotencyKey: row.idempotencyKey,
  };
}

function itemModel(row: typeof dataQualityRemediationItems.$inferSelect): DataQualityRemediationItem {
  return {
    id: row.id, runId: row.runId, exceptionId: row.exceptionId, actionCode: actionModel(row.actionCode),
    status: row.status as DataQualityRemediationItem["status"],
    before: row.beforeSnapshot as RemediationSnapshot, after: row.afterSnapshot as RemediationSnapshot,
    preconditionHash: row.preconditionHash, appliedAt: row.appliedAt, rolledBackAt: row.rolledBackAt,
    errorCode: row.errorCode, updatedAt: row.updatedAt,
  };
}

function actionModel(value: string): DataQualityRemediationAction {
  if ((DATA_QUALITY_REMEDIATION_ACTIONS as readonly string[]).includes(value)) return value as DataQualityRemediationAction;
  throw new Error(`Unsupported data-quality remediation action: ${value}`);
}

function exceptionModel(row: typeof dataQualityExceptions.$inferSelect): DataQualityException {
  return {
    id: row.id, runId: row.runId, universityId: row.universityId, facultyId: row.facultyId,
    checkCode: row.checkCode, entityType: row.entityType, entityId: row.entityId,
    fingerprint: row.fingerprint, severity: row.severity as DataQualityException["severity"],
    details: (row.details as Record<string, unknown>) ?? {}, status: row.status as DataQualityException["status"],
    assigneeId: row.assigneeId, resolutionNote: row.resolutionNote, firstSeenAt: row.firstSeenAt,
    lastSeenAt: row.lastSeenAt, resolvedAt: row.resolvedAt, resolvedBy: row.resolvedBy,
    createdAt: row.createdAt, updatedAt: row.updatedAt,
  };
}

function details(run: typeof dataQualityRemediationRuns.$inferSelect, items: Array<typeof dataQualityRemediationItems.$inferSelect>): DataQualityRemediationDetails {
  return { run: runModel(run), items: items.map(itemModel) };
}

function scopeSql(alias: "student" | "subject" | "apiKey", scope: DataQualityScope) {
  if (alias === "student") return scope.facultyId !== undefined ? sql`s."facultyId" = ${scope.facultyId}` : sql`(s."universityId" = ${scope.universityId} OR f.university_id = ${scope.universityId})`;
  if (alias === "subject") return scope.facultyId !== undefined ? sql`a."facultyId" = ${scope.facultyId}` : sql`(a."universityId" = ${scope.universityId} OR af.university_id = ${scope.universityId})`;
  return scope.facultyId !== undefined ? sql`k."facultyId" = ${scope.facultyId}` : sql`(k."universityId" = ${scope.universityId} OR f.university_id = ${scope.universityId})`;
}

export class DataQualityRemediationRepository implements IDataQualityRemediationRepository {
  constructor(private readonly db: Db) {}

  async findException(scope: DataQualityScope, id: number): Promise<Result<DataQualityException | null>> {
    return repoTry("DataQualityRemediationRepository.findException", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select().from(dataQualityExceptions).where(and(eq(dataQualityExceptions.id, id), ...exceptionScopeConditions(scope))).limit(1);
      return row ? exceptionModel(row) : null;
    });
  }

  async previewItem(scope: DataQualityScope, exception: DataQualityException, actionCode: DataQualityRemediationAction): Promise<Result<RemediationPreview | null>> {
    return repoTry("DataQualityRemediationRepository.previewItem", MessageCode.INTERNAL_ERROR, async () => {
      if (exception.entityId === null) return null;
      const id = exception.entityId;
      let before: RemediationSnapshot | null = null;
      let after: RemediationSnapshot | null = null;

      if (actionCode === "fix_student_university_from_faculty") {
        const result = await this.db.execute(sql`
          SELECT s.id, s."universityId" AS university_id, s."facultyId" AS faculty_id, f.university_id AS faculty_university_id
          FROM students s LEFT JOIN faculties f ON f.id = s."facultyId"
          WHERE s.id = ${id} AND ${scopeSql("student", scope)}
            AND s."facultyId" IS NOT NULL AND f.id IS NOT NULL
            AND s."universityId" IS DISTINCT FROM f.university_id
        `);
        const row = result.rows[0] as { id: number; university_id: number | null; faculty_id: number; faculty_university_id: number } | undefined;
        if (!row) return null;
        before = { entityType: "student", entityId: row.id, universityId: row.university_id, facultyId: row.faculty_id };
        after = { ...before, universityId: row.faculty_university_id };
      } else if (actionCode === "clear_subject_invalid_department_link") {
        const result = await this.db.execute(sql`
          SELECT sub.id, sub.department_id, d.faculty_id AS department_faculty_id, a."facultyId" AS assistant_faculty_id
          FROM subjects sub JOIN assistants a ON a.id = sub.assistant_id
          LEFT JOIN departments d ON d.id = sub.department_id
          LEFT JOIN faculties af ON af.id = a."facultyId"
          WHERE sub.id = ${id} AND ${scopeSql("subject", scope)}
            AND sub.department_id IS NOT NULL AND d.id IS NOT NULL
            AND a."facultyId" IS NOT NULL AND d.faculty_id IS DISTINCT FROM a."facultyId"
        `);
        const row = result.rows[0] as { id: number; department_id: number; department_faculty_id: number; assistant_faculty_id: number } | undefined;
        if (!row) return null;
        before = { entityType: "subject", entityId: row.id, departmentId: row.department_id, assistantFacultyId: row.assistant_faculty_id, linkedFacultyId: row.department_faculty_id };
        after = { ...before, departmentId: null };
      } else if (actionCode === "clear_subject_invalid_study_program_link") {
        const result = await this.db.execute(sql`
          SELECT sub.id, sub.study_program_id, p.faculty_id AS program_faculty_id, a."facultyId" AS assistant_faculty_id
          FROM subjects sub JOIN assistants a ON a.id = sub.assistant_id
          LEFT JOIN study_programs p ON p.id = sub.study_program_id
          LEFT JOIN faculties af ON af.id = a."facultyId"
          WHERE sub.id = ${id} AND ${scopeSql("subject", scope)}
            AND sub.study_program_id IS NOT NULL AND p.id IS NOT NULL
            AND a."facultyId" IS NOT NULL AND p.faculty_id IS DISTINCT FROM a."facultyId"
        `);
        const row = result.rows[0] as { id: number; study_program_id: number; program_faculty_id: number; assistant_faculty_id: number } | undefined;
        if (!row) return null;
        before = { entityType: "subject", entityId: row.id, studyProgramId: row.study_program_id, assistantFacultyId: row.assistant_faculty_id, linkedFacultyId: row.program_faculty_id };
        after = { ...before, studyProgramId: null };
      } else if (actionCode === "fix_api_key_to_faculty_scope") {
        const result = await this.db.execute(sql`
          SELECT k.id, k."universityId" AS university_id, k."facultyId" AS faculty_id, f.university_id AS faculty_university_id
          FROM api_keys k LEFT JOIN faculties f ON f.id = k."facultyId"
          LEFT JOIN universities kf ON kf.id = k."universityId"
          WHERE k.id = ${id} AND ${scopeSql("apiKey", scope)}
            AND k."universityId" IS NOT NULL AND k."facultyId" IS NOT NULL
            AND f.id IS NOT NULL
        `);
        const row = result.rows[0] as { id: number; university_id: number; faculty_id: number; faculty_university_id: number } | undefined;
        if (!row) return null;
        before = { entityType: "api_key", entityId: row.id, universityId: row.university_id, facultyId: row.faculty_id };
        after = { ...before, universityId: null };
      }

      if (!before || !after) return null;
      return { exception, actionCode, ruleVersion: "2026-08-10.1", reversible: true, before, after, preconditionHash: remediationPreconditionHash(before) };
    });
  }

  async createDraft(input: { scope: DataQualityScope; createdBy: number; actionCode: DataQualityRemediationAction; ruleVersion: string; idempotencyKey: string; requestHash: string; previews: RemediationPreview[] }): Promise<Result<DataQualityRemediationDetails>> {
    return repoTry("DataQualityRemediationRepository.createDraft", MessageCode.INTERNAL_ERROR, async () => this.db.transaction(async (tx) => {
      const lockKey = `dq-remediation:${input.scope.universityId ?? "u"}:${input.scope.facultyId ?? "f"}:${input.idempotencyKey}`;
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${lockKey}, 0))`);
      const existing = await tx.select().from(dataQualityRemediationRuns).where(and(
        ...scopeConditions(input.scope),
        eq(dataQualityRemediationRuns.idempotencyKey, input.idempotencyKey),
      )).limit(1);
      if (existing[0]) {
        if (existing[0].requestHash !== input.requestHash) return ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_IDEMPOTENCY_CONFLICT);
        const existingItems = await tx.select().from(dataQualityRemediationItems).where(eq(dataQualityRemediationItems.runId, existing[0].id)).orderBy(dataQualityRemediationItems.id);
        return details(existing[0], existingItems);
      }
      const [run] = await tx.insert(dataQualityRemediationRuns).values({
        universityId: input.scope.universityId ?? null, facultyId: input.scope.facultyId ?? null,
        createdBy: input.createdBy, actionCode: input.actionCode, ruleVersion: input.ruleVersion,
        status: "draft", itemCount: input.previews.length, idempotencyKey: input.idempotencyKey, requestHash: input.requestHash,
      }).returning();
      const items = await tx.insert(dataQualityRemediationItems).values(input.previews.map((preview) => ({
        runId: run.id, exceptionId: preview.exception.id, actionCode: preview.actionCode,
        status: "preview", beforeSnapshot: preview.before, afterSnapshot: preview.after,
        preconditionHash: preview.preconditionHash,
      }))).returning();
      return details(run, items);
    }));
  }

  async getDetails(scope: DataQualityScope, runId: number): Promise<Result<DataQualityRemediationDetails | null>> {
    return repoTry("DataQualityRemediationRepository.getDetails", MessageCode.INTERNAL_ERROR, async () => {
      const [run] = await this.db.select().from(dataQualityRemediationRuns).where(and(eq(dataQualityRemediationRuns.id, runId), ...scopeConditions(scope))).limit(1);
      if (!run) return null;
      const items = await this.db.select().from(dataQualityRemediationItems).where(eq(dataQualityRemediationItems.runId, runId)).orderBy(dataQualityRemediationItems.id);
      return details(run, items);
    });
  }

  async list(scope: DataQualityScope, page: number, limit: number): Promise<Result<{ data: DataQualityRemediationRun[]; total: number; page: number; limit: number; totalPages: number }>> {
    return repoTry("DataQualityRemediationRepository.list", MessageCode.INTERNAL_ERROR, async () => {
      const where = scopeConditions(scope);
      const [{ count }] = await this.db.select({ count: sql<number>`count(*)::int` }).from(dataQualityRemediationRuns).where(and(...where));
      const rows = await this.db.select().from(dataQualityRemediationRuns).where(and(...where)).orderBy(desc(dataQualityRemediationRuns.createdAt)).limit(limit).offset((page - 1) * limit);
      return { data: rows.map(runModel), total: count, page, limit, totalPages: Math.ceil(count / limit) };
    });
  }

  async process(batchSize: number): Promise<Result<{ processed: number; runs: number }>> {
    return repoTry("DataQualityRemediationRepository.process", MessageCode.INTERNAL_ERROR, async () => {
      const candidates = await this.db.transaction(async (tx) => {
        const rows = (await tx.execute(sql`SELECT id, university_id, faculty_id, created_by FROM data_quality_remediation_runs
          WHERE status IN ('approved', 'applying') AND (lease_until IS NULL OR lease_until < now())
          ORDER BY created_at LIMIT ${Math.min(batchSize, 10)} FOR UPDATE SKIP LOCKED`)).rows as Array<{ id: number; university_id: number | null; faculty_id: number | null; created_by: number }>;
        for (const row of rows) await tx.execute(sql`UPDATE data_quality_remediation_runs SET lease_until = now() + interval '30 seconds', updated_at = now() WHERE id = ${row.id}`);
        return rows;
      });
      let processed = 0;
      for (const candidate of candidates) {
        const scope: DataQualityScope = candidate.faculty_id !== null ? { facultyId: Number(candidate.faculty_id) } : { universityId: Number(candidate.university_id) };
        const result = await this.apply(scope, Number(candidate.id), Number(candidate.created_by));
        if (result.ok && result.value) processed += result.value.items.filter((item) => item.status === "applied").length;
      }
      return { processed, runs: candidates.length };
    });
  }

  async approve(scope: DataQualityScope, runId: number, actorId: number): Promise<Result<DataQualityRemediationDetails | null>> {
    return repoTry("DataQualityRemediationRepository.approve", MessageCode.INTERNAL_ERROR, async () => {
      const [run] = await this.db.update(dataQualityRemediationRuns).set({ status: "approved", approvedBy: actorId, approvedAt: new Date() })
        .where(and(eq(dataQualityRemediationRuns.id, runId), ...scopeConditions(scope), eq(dataQualityRemediationRuns.status, "draft"))).returning();
      if (!run) return null;
      const items = await this.db.select().from(dataQualityRemediationItems).where(eq(dataQualityRemediationItems.runId, runId)).orderBy(dataQualityRemediationItems.id);
      return details(run, items);
    });
  }

  async apply(scope: DataQualityScope, runId: number, actorId: number): Promise<Result<DataQualityRemediationDetails | null>> {
    return repoTry("DataQualityRemediationRepository.apply", MessageCode.INTERNAL_ERROR, async () => this.db.transaction(async (tx) => {
      const [run] = await tx.select().from(dataQualityRemediationRuns).where(and(eq(dataQualityRemediationRuns.id, runId), ...scopeConditions(scope))).for("update").limit(1);
      if (!run) return null;
      if (run.status !== "approved" && run.status !== "applying" && run.status !== "partial_failed") return ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_APPROVAL_REQUIRED);
      await tx.update(dataQualityRemediationRuns).set({ status: "applying", leaseUntil: new Date(Date.now() + 30_000), errorCode: null, updatedAt: new Date() }).where(eq(dataQualityRemediationRuns.id, runId));
      const items = await tx.select().from(dataQualityRemediationItems).where(and(eq(dataQualityRemediationItems.runId, runId), sql`${dataQualityRemediationItems.status} IN ('preview', 'failed')`)).orderBy(dataQualityRemediationItems.id).limit(25);
      let successCount = run.successCount;
      let failureCount = 0;
      for (const item of items) {
        const applied = await applyItem(tx, item);
        if (applied) {
          successCount += 1;
          await tx.update(dataQualityRemediationItems).set({ status: "applied", appliedAt: new Date(), errorCode: null, updatedAt: new Date() }).where(eq(dataQualityRemediationItems.id, item.id));
          await tx.update(dataQualityExceptions).set({ status: "resolved", resolutionNote: `Remediated by ${item.actionCode}`, resolvedAt: new Date(), resolvedBy: actorId, updatedAt: new Date() }).where(eq(dataQualityExceptions.id, item.exceptionId));
        } else {
          failureCount += 1;
          await tx.update(dataQualityRemediationItems).set({ status: "failed", errorCode: MessageCode.DATA_QUALITY_REMEDIATION_PRECONDITION_FAILED, updatedAt: new Date() }).where(eq(dataQualityRemediationItems.id, item.id));
        }
      }
      const [{ count: remaining }] = await tx.select({ count: sql<number>`count(*)::int` }).from(dataQualityRemediationItems).where(and(eq(dataQualityRemediationItems.runId, runId), sql`${dataQualityRemediationItems.status} IN ('preview', 'failed')`));
      const hasRemaining = Number(remaining ?? 0) > 0;
      const status = hasRemaining ? "applying" : failureCount > 0 ? (successCount > 0 ? "partial_failed" : "failed") : "completed";
      const [updated] = await tx.update(dataQualityRemediationRuns).set({ status, successCount, failureCount, completedAt: hasRemaining ? null : new Date(), leaseUntil: hasRemaining ? new Date(Date.now() + 30_000) : null, updatedAt: new Date(), errorCode: failureCount > 0 ? MessageCode.DATA_QUALITY_REMEDIATION_PRECONDITION_FAILED : null }).where(eq(dataQualityRemediationRuns.id, runId)).returning();
      const updatedItems = await tx.select().from(dataQualityRemediationItems).where(eq(dataQualityRemediationItems.runId, runId)).orderBy(dataQualityRemediationItems.id);
      return details(updated, updatedItems);
    }));
  }

  async rollback(scope: DataQualityScope, runId: number, _actorId: number): Promise<Result<DataQualityRemediationDetails | null>> {
    return repoTry("DataQualityRemediationRepository.rollback", MessageCode.INTERNAL_ERROR, async () => this.db.transaction(async (tx) => {
      const [run] = await tx.select().from(dataQualityRemediationRuns).where(and(eq(dataQualityRemediationRuns.id, runId), ...scopeConditions(scope))).for("update").limit(1);
      if (!run) return null;
      if (run.status !== "completed" && run.status !== "partial_failed") return ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_ROLLBACK_UNAVAILABLE);
      const items = await tx.select().from(dataQualityRemediationItems).where(and(eq(dataQualityRemediationItems.runId, runId), eq(dataQualityRemediationItems.status, "applied"))).orderBy(desc(dataQualityRemediationItems.id));
      for (const item of items) {
        const restored = await rollbackItem(tx, item);
        if (!restored) return ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_PRECONDITION_FAILED);
        await tx.update(dataQualityRemediationItems).set({ status: "rolled_back", rolledBackAt: new Date(), updatedAt: new Date() }).where(eq(dataQualityRemediationItems.id, item.id));
        await tx.update(dataQualityExceptions).set({ status: "open", resolutionNote: null, resolvedAt: null, resolvedBy: null, updatedAt: new Date() }).where(eq(dataQualityExceptions.id, item.exceptionId));
      }
      const [updated] = await tx.update(dataQualityRemediationRuns).set({ status: "rolled_back", successCount: 0, completedAt: new Date(), errorCode: null }).where(eq(dataQualityRemediationRuns.id, runId)).returning();
      const updatedItems = await tx.select().from(dataQualityRemediationItems).where(eq(dataQualityRemediationItems.runId, runId)).orderBy(dataQualityRemediationItems.id);
      return details(updated, updatedItems);
    }));
  }
}

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

async function applyItem(tx: Tx, item: typeof dataQualityRemediationItems.$inferSelect): Promise<boolean> {
  const before = item.beforeSnapshot as RemediationSnapshot;
  const after = item.afterSnapshot as RemediationSnapshot;
  if (item.preconditionHash !== remediationPreconditionHash(before)) return false;
  const id = Number(before.entityId);
  if (item.actionCode === "fix_student_university_from_faculty") {
    const result = await tx.execute(sql`UPDATE students s SET "universityId" = f.university_id
      FROM faculties f WHERE s.id = ${id} AND s."facultyId" = f.id
      AND s."facultyId" IS NOT DISTINCT FROM ${before.facultyId}
      AND s."universityId" IS NOT DISTINCT FROM ${before.universityId}
      AND f.university_id IS NOT DISTINCT FROM ${after.universityId}
      RETURNING s.id`);
    if (result.rows.length > 0) return true;
    return Boolean((await tx.execute(sql`SELECT 1 FROM students s WHERE s.id = ${id} AND s."facultyId" IS NOT DISTINCT FROM ${before.facultyId} AND s."universityId" IS NOT DISTINCT FROM ${after.universityId} LIMIT 1`)).rows.length);
  }
  if (item.actionCode === "clear_subject_invalid_department_link") {
    const result = await tx.execute(sql`UPDATE subjects sub SET department_id = NULL
      FROM assistants a, departments d WHERE sub.id = ${id} AND sub.assistant_id = a.id AND sub.department_id = d.id
      AND sub.department_id IS NOT DISTINCT FROM ${before.departmentId}
      AND a."facultyId" IS NOT NULL AND d.faculty_id IS DISTINCT FROM a."facultyId"
      RETURNING sub.id`);
    if (result.rows.length > 0) return true;
    return Boolean((await tx.execute(sql`SELECT 1 FROM subjects sub JOIN assistants a ON a.id = sub.assistant_id WHERE sub.id = ${id} AND sub.department_id IS NULL AND a."facultyId" IS NOT DISTINCT FROM ${before.assistantFacultyId} LIMIT 1`)).rows.length);
  }
  if (item.actionCode === "clear_subject_invalid_study_program_link") {
    const result = await tx.execute(sql`UPDATE subjects sub SET study_program_id = NULL
      FROM assistants a, study_programs p WHERE sub.id = ${id} AND sub.assistant_id = a.id AND sub.study_program_id = p.id
      AND sub.study_program_id IS NOT DISTINCT FROM ${before.studyProgramId}
      AND a."facultyId" IS NOT NULL AND p.faculty_id IS DISTINCT FROM a."facultyId"
      RETURNING sub.id`);
    if (result.rows.length > 0) return true;
    return Boolean((await tx.execute(sql`SELECT 1 FROM subjects sub JOIN assistants a ON a.id = sub.assistant_id WHERE sub.id = ${id} AND sub.study_program_id IS NULL AND a."facultyId" IS NOT DISTINCT FROM ${before.assistantFacultyId} LIMIT 1`)).rows.length);
  }
  if (item.actionCode === "fix_api_key_to_faculty_scope") {
    const result = await tx.execute(sql`UPDATE api_keys k SET "universityId" = NULL
      FROM faculties f WHERE k.id = ${id} AND k."facultyId" = f.id
      AND k."universityId" IS NOT DISTINCT FROM ${before.universityId}
      AND k."facultyId" IS NOT DISTINCT FROM ${after.facultyId}
      AND f.university_id IS NOT DISTINCT FROM ${before.universityId}
      RETURNING k.id`);
    if (result.rows.length > 0) return true;
    return Boolean((await tx.execute(sql`SELECT 1 FROM api_keys WHERE id = ${id} AND "universityId" IS NULL AND "facultyId" IS NOT DISTINCT FROM ${before.facultyId} LIMIT 1`)).rows.length);
  }
  return false;
}

async function rollbackItem(tx: Tx, item: typeof dataQualityRemediationItems.$inferSelect): Promise<boolean> {
  const before = item.beforeSnapshot as RemediationSnapshot;
  const after = item.afterSnapshot as RemediationSnapshot;
  const id = Number(before.entityId);
  if (item.actionCode === "fix_student_university_from_faculty") {
    const result = await tx.execute(sql`UPDATE students SET "universityId" = ${before.universityId}
      WHERE id = ${id} AND "facultyId" IS NOT DISTINCT FROM ${before.facultyId}
        AND "universityId" IS NOT DISTINCT FROM ${after.universityId} RETURNING id`);
    return result.rows.length > 0 || Boolean((await tx.execute(sql`SELECT 1 FROM students WHERE id = ${id} AND "universityId" IS NOT DISTINCT FROM ${before.universityId} LIMIT 1`)).rows.length);
  }
  if (item.actionCode === "clear_subject_invalid_department_link") {
    const result = await tx.execute(sql`UPDATE subjects sub SET department_id = ${before.departmentId}
      WHERE sub.id = ${id} AND sub.department_id IS NULL
        AND EXISTS (SELECT 1 FROM assistants a WHERE a.id = sub.assistant_id AND a."facultyId" IS NOT DISTINCT FROM ${before.assistantFacultyId}) RETURNING sub.id`);
    return result.rows.length > 0 || Boolean((await tx.execute(sql`SELECT 1 FROM subjects WHERE id = ${id} AND department_id IS NOT DISTINCT FROM ${before.departmentId} LIMIT 1`)).rows.length);
  }
  if (item.actionCode === "clear_subject_invalid_study_program_link") {
    const result = await tx.execute(sql`UPDATE subjects sub SET study_program_id = ${before.studyProgramId}
      WHERE sub.id = ${id} AND sub.study_program_id IS NULL
        AND EXISTS (SELECT 1 FROM assistants a WHERE a.id = sub.assistant_id AND a."facultyId" IS NOT DISTINCT FROM ${before.assistantFacultyId}) RETURNING sub.id`);
    return result.rows.length > 0 || Boolean((await tx.execute(sql`SELECT 1 FROM subjects WHERE id = ${id} AND study_program_id IS NOT DISTINCT FROM ${before.studyProgramId} LIMIT 1`)).rows.length);
  }
  if (item.actionCode === "fix_api_key_to_faculty_scope") {
    const result = await tx.execute(sql`UPDATE api_keys SET "universityId" = ${before.universityId}
      WHERE id = ${id} AND "universityId" IS NULL AND "facultyId" IS NOT DISTINCT FROM ${before.facultyId} RETURNING id`);
    return result.rows.length > 0 || Boolean((await tx.execute(sql`SELECT 1 FROM api_keys WHERE id = ${id} AND "universityId" IS NOT DISTINCT FROM ${before.universityId} LIMIT 1`)).rows.length);
  }
  return false;
}
