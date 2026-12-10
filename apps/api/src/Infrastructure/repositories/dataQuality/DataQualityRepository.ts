import { and, desc, eq, notInArray, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { dataQualityExceptions, dataQualityRuns } from "../../db/schema";
import type { IDataQualityRepository, DataQualityFindingInput } from "../../../Domain/repositories/dataQuality/IDataQualityRepository";
import type { DataQualityException, DataQualityExceptionFilters, DataQualityRun, DataQualityScope } from "../../../Domain/models/DataQuality";
import type { PageResult } from "../../../shared/pagination";
import { MessageCode } from "../../../shared/errorCode";
import { type Result } from "../../../shared/result";
import { repoTry } from "../repoTry";
import { insertAndReturn, mysqlRows, updateAndReturn } from "../shared/mysqlWrites";
import { isDuplicateKeyError } from "../../../shared/databaseErrors";

type Summary = DataQualityRun["summary"];
const emptySummary = (): Summary => ({ total: 0, critical: 0, high: 0, medium: 0, low: 0 });
const runModel = (r: typeof dataQualityRuns.$inferSelect): DataQualityRun => ({
  id: r.id, universityId: r.universityId, facultyId: r.facultyId, initiatedBy: r.initiatedBy,
  status: r.status as DataQualityRun["status"], startedAt: r.startedAt, finishedAt: r.finishedAt,
  summary: (r.summary as Summary) ?? emptySummary(), errorCode: r.errorCode,
});
const exceptionModel = (r: typeof dataQualityExceptions.$inferSelect): DataQualityException => ({
  id: r.id, runId: r.runId, universityId: r.universityId, facultyId: r.facultyId, checkCode: r.checkCode,
  entityType: r.entityType, entityId: r.entityId, fingerprint: r.fingerprint,
  severity: r.severity as DataQualityException["severity"], details: (r.details as Record<string, unknown>) ?? {},
  status: r.status as DataQualityException["status"], assigneeId: r.assigneeId, resolutionNote: r.resolutionNote,
  firstSeenAt: r.firstSeenAt, lastSeenAt: r.lastSeenAt, resolvedAt: r.resolvedAt, resolvedBy: r.resolvedBy,
  createdAt: r.createdAt, updatedAt: r.updatedAt,
});

function scopeConditions(scope: DataQualityScope) {
  const conditions = [];
  if (scope.universityId !== undefined) conditions.push(eq(dataQualityRuns.universityId, scope.universityId));
  if (scope.facultyId !== undefined) conditions.push(eq(dataQualityRuns.facultyId, scope.facultyId));
  return conditions;
}

function exceptionScopeConditions(scope: DataQualityScope) {
  const conditions = [];
  if (scope.universityId !== undefined) conditions.push(eq(dataQualityExceptions.universityId, scope.universityId));
  if (scope.facultyId !== undefined) conditions.push(eq(dataQualityExceptions.facultyId, scope.facultyId));
  return conditions;
}

export class DataQualityRepository implements IDataQualityRepository {
  constructor(private readonly db: Db) {}

  async findRunning(scope: DataQualityScope): Promise<Result<DataQualityRun | null>> {
    return repoTry("DataQualityRepository.findRunning", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select().from(dataQualityRuns).where(and(eq(dataQualityRuns.status, "running"), ...scopeConditions(scope))).orderBy(desc(dataQualityRuns.startedAt), desc(dataQualityRuns.id)).limit(1);
      return row ? runModel(row) : null;
    });
  }

  async getOrCreateRun(actorId: number, scope: DataQualityScope): Promise<Result<{ run: DataQualityRun; created: boolean }>> {
    return repoTry("DataQualityRepository.getOrCreateRun", MessageCode.INTERNAL_ERROR, async () => {
      return this.db.transaction(async (tx) => {
        const [existing] = await tx.select().from(dataQualityRuns)
          .where(and(eq(dataQualityRuns.status, "running"), ...scopeConditions(scope)))
          .orderBy(desc(dataQualityRuns.startedAt), desc(dataQualityRuns.id)).limit(1);
        if (existing) return { run: runModel(existing), created: false };
        try {
          const row = await insertAndReturn(tx, dataQualityRuns, { universityId: scope.universityId ?? null, facultyId: scope.facultyId ?? null, initiatedBy: actorId, status: "running" });
          return { run: runModel(row), created: true };
        } catch (error) {
          if (!isDuplicateKeyError(error)) throw error;
          const [winner] = await tx.select().from(dataQualityRuns)
            .where(and(eq(dataQualityRuns.status, "running"), ...scopeConditions(scope))).for("update").limit(1);
          if (!winner) throw error;
          return { run: runModel(winner), created: false };
        }
      });
    });
  }

  async finishRun(id: number, status: DataQualityRun["status"], summary: Summary, errorCode: string | null = null): Promise<Result<DataQualityRun | null>> {
    return repoTry("DataQualityRepository.finishRun", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await updateAndReturn(this.db, dataQualityRuns, { status, summary, errorCode, finishedAt: new Date() }, eq(dataQualityRuns.id, id));
      return row ? runModel(row) : null;
    });
  }

  async listRuns(scope: DataQualityScope, page: number, limit: number): Promise<Result<PageResult<DataQualityRun>>> {
    return repoTry("DataQualityRepository.listRuns", MessageCode.INTERNAL_ERROR, async () => {
      const where = scopeConditions(scope);
      const [{ count }] = await this.db.select({ count: sql<number>`count(*)` }).from(dataQualityRuns).where(and(...where));
      const rows = await this.db.select().from(dataQualityRuns).where(and(...where)).orderBy(desc(dataQualityRuns.startedAt), desc(dataQualityRuns.id)).limit(limit).offset((page - 1) * limit);
      return { data: rows.map(runModel), total: count, page, limit, totalPages: Math.ceil(count / limit) };
    });
  }

  async scan(scope: DataQualityScope): Promise<Result<DataQualityFindingInput[]>> {
    return repoTry("DataQualityRepository.scan", MessageCode.INTERNAL_ERROR, async () => {
      const f = scope.facultyId !== undefined ? sql`AND s.facultyId = ${scope.facultyId}` : scope.universityId !== undefined ? sql`AND s.universityId = ${scope.universityId}` : sql``;
      const a = scope.facultyId !== undefined ? sql`AND a.facultyId = ${scope.facultyId}` : scope.universityId !== undefined ? sql`AND (a.universityId = ${scope.universityId} OR f.university_id = ${scope.universityId})` : sql``;
      const k = scope.facultyId !== undefined ? sql`AND k.facultyId = ${scope.facultyId}` : scope.universityId !== undefined ? sql`AND (k.universityId = ${scope.universityId} OR fk.university_id = ${scope.universityId})` : sql``;
      const rows: Array<DataQualityFindingInput & { fingerprintKey: string }> = [];

      const duplicateEmails = await this.db.execute(sql`
        SELECT s.id, lower(s.email) AS fingerprint_key, count(*) OVER (PARTITION BY lower(s.email), s.universityId) AS group_size
        FROM students s
        WHERE s.isActive = true ${f}
          AND EXISTS (SELECT 1 FROM students d WHERE d.isActive = true AND d.universityId <=> s.universityId AND lower(d.email) = lower(s.email) GROUP BY lower(d.email), d.universityId HAVING count(*) > 1)
      `);
      for (const r of mysqlRows<{ id: number; fingerprint_key: string; group_size: number }>(duplicateEmails)) rows.push({ checkCode: "duplicate_student_email", entityType: "student", entityId: Number(r.id), fingerprint: "", fingerprintKey: r.fingerprint_key, severity: "high", details: { field: "email", duplicateCount: Number(r.group_size) } });

      const duplicateIndexes = await this.db.execute(sql`
        SELECT s.id, concat(s.facultyId, ':', s.smer, ':', s.indexNumber, ':', s.enrollmentYear) AS fingerprint_key,
               count(*) OVER (PARTITION BY s.facultyId, s.smer, s.indexNumber, s.enrollmentYear) AS group_size
        FROM students s
        WHERE s.isActive = true ${f}
          AND s.allowDuplicateIndex = false
          AND EXISTS (
            SELECT 1 FROM students d WHERE d.isActive = true AND d.allowDuplicateIndex = false
              AND d.facultyId <=> s.facultyId AND d.smer = s.smer AND d.indexNumber = s.indexNumber AND d.enrollmentYear = s.enrollmentYear
            GROUP BY d.facultyId, d.smer, d.indexNumber, d.enrollmentYear HAVING count(*) > 1
          )
      `);
      for (const r of mysqlRows<{ id: number; fingerprint_key: string; group_size: number }>(duplicateIndexes)) rows.push({ checkCode: "duplicate_student_index", entityType: "student", entityId: Number(r.id), fingerprint: "", fingerprintKey: r.fingerprint_key, severity: "high", details: { field: "indexNumber", duplicateCount: Number(r.group_size) } });

      const studentsOwnership = await this.db.execute(sql`
        SELECT s.id, concat('student:', s.id) AS fingerprint_key
        FROM students s LEFT JOIN faculties sf ON sf.id = s.facultyId
          WHERE true ${f}
          AND ((s.facultyId IS NOT NULL AND sf.id IS NULL) OR (s.facultyId IS NOT NULL AND s.universityId IS NOT NULL AND sf.university_id <> s.universityId))
      `);
      for (const r of mysqlRows<{ id: number; fingerprint_key: string }>(studentsOwnership)) rows.push({ checkCode: "student_ownership_mismatch", entityType: "student", entityId: Number(r.id), fingerprint: "", fingerprintKey: r.fingerprint_key, severity: "critical", details: { fields: ["universityId", "facultyId"] } });

      const subjectOwnership = await this.db.execute(sql`
        SELECT sub.id, concat('subject:', sub.id) AS fingerprint_key
        FROM subjects sub LEFT JOIN assistants a ON a.id = sub.assistant_id LEFT JOIN faculties f ON f.id = a.facultyId
        WHERE true ${a}
          AND (a.id IS NULL OR a.facultyId IS NULL OR f.id IS NULL OR (a.universityId IS NOT NULL AND a.universityId <> f.university_id)
               OR (sub.department_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM departments d WHERE d.id = sub.department_id AND d.faculty_id = a.facultyId))
               OR (sub.study_program_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM study_programs p WHERE p.id = sub.study_program_id AND p.faculty_id = a.facultyId)))
      `);
      for (const r of mysqlRows<{ id: number; fingerprint_key: string }>(subjectOwnership)) rows.push({ checkCode: "subject_ownership_mismatch", entityType: "subject", entityId: Number(r.id), fingerprint: "", fingerprintKey: r.fingerprint_key, severity: "critical", details: { fields: ["subject", "faculty", "university"] } });

      const malformedKeys = await this.db.execute(sql`
        SELECT k.id, concat('api-key:', k.id) AS fingerprint_key
        FROM api_keys k LEFT JOIN faculties fk ON fk.id = k.facultyId
        WHERE ((k.universityId IS NULL AND k.facultyId IS NULL) OR (k.universityId IS NOT NULL AND k.facultyId IS NOT NULL)) ${k}
      `);
      for (const r of mysqlRows<{ id: number; fingerprint_key: string }>(malformedKeys)) rows.push({ checkCode: "malformed_api_key_binding", entityType: "api_key", entityId: Number(r.id), fingerprint: "", fingerprintKey: r.fingerprint_key, severity: "high", details: { fields: ["universityId", "facultyId"] } });

      return rows;
    });
  }

  async persistRunResult(runId: number, scope: DataQualityScope, findings: DataQualityFindingInput[], summary: Summary): Promise<Result<DataQualityRun | null>> {
    return repoTry("DataQualityRepository.persistRunResult", MessageCode.INTERNAL_ERROR, async () => {
      return this.db.transaction(async (tx) => {
        const now = new Date();
        if (findings.length > 0) {
          await tx.insert(dataQualityExceptions).values(findings.map((finding) => ({
            runId, universityId: scope.universityId ?? null, facultyId: scope.facultyId ?? null, checkCode: finding.checkCode,
            entityType: finding.entityType, entityId: finding.entityId, fingerprint: finding.fingerprint, severity: finding.severity,
            details: finding.details, status: "open" as const,
          }))).onDuplicateKeyUpdate({ set: {
            runId, severity: sql`VALUES(severity)`, details: sql`VALUES(details)`, lastSeenAt: now, updatedAt: now,
            status: sql`CASE WHEN ${dataQualityExceptions.status} = 'stale' THEN 'open' ELSE ${dataQualityExceptions.status} END`,
            resolvedAt: sql`CASE WHEN ${dataQualityExceptions.status} = 'stale' THEN NULL ELSE ${dataQualityExceptions.resolvedAt} END`,
            resolvedBy: sql`CASE WHEN ${dataQualityExceptions.status} = 'stale' THEN NULL ELSE ${dataQualityExceptions.resolvedBy} END`,
          }});
        }

        // Findings absent from a successful scan are not silently left open. They become stale;
        // a later scan that sees them again reopens them automatically. Manually resolved/ignored
        // records are preserved as an explicit operator decision.
        const absentFindings = findings.length > 0 ? notInArray(dataQualityExceptions.fingerprint, findings.map(({ fingerprint }) => fingerprint)) : undefined;
        await tx.update(dataQualityExceptions).set({ status: "stale", updatedAt: now }).where(and(
          ...exceptionScopeConditions(scope),
          sql`${dataQualityExceptions.status} IN ('open', 'acknowledged')`,
          absentFindings,
        ));

        const [row] = await updateAndReturn(tx, dataQualityRuns, { status: "completed", summary, errorCode: null, finishedAt: now }, eq(dataQualityRuns.id, runId));
        return row ? runModel(row) : null;
      });
    });
  }

  async listExceptions(scope: DataQualityScope, filters: DataQualityExceptionFilters): Promise<Result<PageResult<DataQualityException>>> {
    return repoTry("DataQualityRepository.listExceptions", MessageCode.INTERNAL_ERROR, async () => {
      const conditions = [];
      conditions.push(...exceptionScopeConditions(scope));
      if (filters.status) conditions.push(eq(dataQualityExceptions.status, filters.status));
      if (filters.severity) conditions.push(eq(dataQualityExceptions.severity, filters.severity));
      if (filters.checkCode) conditions.push(eq(dataQualityExceptions.checkCode, filters.checkCode));
      if (filters.entityType) conditions.push(eq(dataQualityExceptions.entityType, filters.entityType));
      const where = and(...conditions);
      const [{ count }] = await this.db.select({ count: sql<number>`count(*)` }).from(dataQualityExceptions).where(where);
      const rows = await this.db.select().from(dataQualityExceptions).where(where).orderBy(desc(dataQualityExceptions.lastSeenAt), desc(dataQualityExceptions.id)).limit(filters.limit).offset((filters.page - 1) * filters.limit);
      return { data: rows.map(exceptionModel), total: count, page: filters.page, limit: filters.limit, totalPages: Math.ceil(count / filters.limit) };
    });
  }

  async findException(scope: DataQualityScope, id: number): Promise<Result<DataQualityException | null>> {
    return repoTry("DataQualityRepository.findException", MessageCode.INTERNAL_ERROR, async () => {
      const conditions = [eq(dataQualityExceptions.id, id)];
      conditions.push(...exceptionScopeConditions(scope));
      const [row] = await this.db.select().from(dataQualityExceptions).where(and(...conditions)).limit(1);
      return row ? exceptionModel(row) : null;
    });
  }

  async updateException(scope: DataQualityScope, id: number, patch: { status: DataQualityException["status"]; assigneeId?: number | null; resolutionNote?: string | null; resolvedAt?: Date | null; resolvedBy?: number | null }): Promise<Result<DataQualityException | null>> {
    return repoTry("DataQualityRepository.updateException", MessageCode.INTERNAL_ERROR, async () => {
      const conditions = [eq(dataQualityExceptions.id, id)];
      conditions.push(...exceptionScopeConditions(scope));
      const update: Partial<typeof dataQualityExceptions.$inferInsert> = { status: patch.status, updatedAt: new Date() };
      if (patch.assigneeId !== undefined) update.assigneeId = patch.assigneeId;
      if (patch.resolutionNote !== undefined) update.resolutionNote = patch.resolutionNote;
      if (patch.resolvedAt !== undefined) update.resolvedAt = patch.resolvedAt;
      if (patch.resolvedBy !== undefined) update.resolvedBy = patch.resolvedBy;
      const [row] = await updateAndReturn(this.db, dataQualityExceptions, update, and(...conditions));
      return row ? exceptionModel(row) : null;
    });
  }
}
