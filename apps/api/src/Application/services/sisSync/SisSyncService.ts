import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import type { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import type { ISubjectEnrollmentRepository } from "../../../Domain/repositories/subject/ISubjectEnrollmentRepository";
import type { ISisSyncRepository } from "../../../Domain/repositories/sisSync/ISisSyncRepository";
import type { SisConnector, SisExternalMapping, SisSyncConflict, SisSyncRun } from "../../../Domain/models/SisSync";
import type { ISisSyncService, SisConnectorInput, SisConnectorPatch, SisPreview, SisRunDetails, SisSyncRequest, SisUserScope } from "../../../Domain/services/sisSync/ISisSyncService";
import { ErrCode, ErrCodeFrom, Ok, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { encryptSisCredentials, decryptSisCredentials } from "../../../Infrastructure/sisSync/credentialVault";
import { CsvSisAdapter } from "../../../Infrastructure/sisSync/adapters/csvSisAdapter";
import { GenericRestSisAdapter } from "../../../Infrastructure/sisSync/adapters/genericRestSisAdapter";
import type { SisAdapter, SisEnrollmentRecord, SisRosterPage, SisStudentRecord } from "../../../Infrastructure/sisSync/adapters/sisAdapter";
import type { Student } from "../../../Domain/models/Student";

const UNUSABLE_PASSWORD_HASH = "!no-login:set-password-pending";

type Plan = {
  entityType: "student" | "enrollment";
  externalId: string;
  action: "create" | "update" | "enroll" | "skip" | "conflict" | "error";
  localId: number | null;
  details: Record<string, unknown>;
  error?: string;
};

function counts(items: Plan[]): Record<string, number> {
  return items.reduce<Record<string, number>>((result, item) => { result[item.action] = (result[item.action] ?? 0) + 1; return result; }, {});
}

function studentSnapshot(student: Student): Record<string, unknown> {
  return { id: student.id, firstName: student.firstName, lastName: student.lastName, email: student.email, smer: student.smer, indexNumber: student.indexNumber, enrollmentYear: student.enrollmentYear, grupa: student.grupa, facultyId: student.facultyId, isActive: student.isActive };
}

export class SisSyncService implements ISisSyncService {
  constructor(
    private readonly repo: ISisSyncRepository,
    private readonly students: IStudentBaseRepository,
    private readonly subjects: ISubjectBaseRepository,
    private readonly enrollments: ISubjectEnrollmentRepository,
    private readonly faculties: IFacultyRepository,
  ) {}

  private facultyId(scope: SisUserScope, requested?: number): number | null {
    return scope.role === "faculty_manager" ? scope.facultyId : (requested ?? scope.facultyId);
  }

  private async connector(scope: SisUserScope, id: number): Promise<Result<SisConnector>> {
    const facultyId = this.facultyId(scope);
    if (!facultyId) return ErrCode(MessageCode.NO_FACULTY_ASSIGNED);
    const result = await this.repo.getConnector(id, facultyId);
    if (!result.ok) return result;
    return result.value ? Ok(result.value) : ErrCode(MessageCode.RESOURCE_NOT_FOUND);
  }

  private adapter(connector: SisConnector, request: SisSyncRequest): Result<SisAdapter> {
    try {
      if (connector.provider === "csv") {
        if (!request.csv) return ErrCode(MessageCode.INVALID_REQUEST);
        return Ok(new CsvSisAdapter(request.csv, connector.fieldMapping));
      }
      if (!connector.baseUrl) return ErrCode(MessageCode.INVALID_REQUEST);
      return Ok(new GenericRestSisAdapter(connector.baseUrl, connector.endpointPath, decryptSisCredentials(connector.credentialsCiphertext), connector.fieldMapping));
    } catch (error) {
      return ErrCodeFrom(MessageCode.INVALID_REQUEST, error);
    }
  }

  listConnectors(scope: SisUserScope): Promise<Result<SisConnector[]>> {
    const facultyId = this.facultyId(scope);
    return facultyId ? this.repo.listConnectors(facultyId) : Promise.resolve(ErrCode(MessageCode.NO_FACULTY_ASSIGNED));
  }

  getConnector(scope: SisUserScope, id: number): Promise<Result<SisConnector>> { return this.connector(scope, id); }

  async createConnector(actorId: number, scope: SisUserScope, input: SisConnectorInput): Promise<Result<SisConnector>> {
    const facultyId = this.facultyId(scope, input.facultyId);
    if (!facultyId || !input.name.trim()) return ErrCode(MessageCode.INVALID_REQUEST);
    if (input.provider === "generic_rest" && !input.baseUrl) return ErrCode(MessageCode.INVALID_REQUEST);
    let credentialsCiphertext: string | null = null;
    try { credentialsCiphertext = encryptSisCredentials(input.credentials); } catch (error) { return ErrCodeFrom(MessageCode.SERVICE_NOT_CONFIGURED, error); }
    return this.repo.createConnector({ facultyId, name: input.name.trim(), provider: input.provider, baseUrl: input.baseUrl?.trim() || null, endpointPath: input.endpointPath?.trim() || "/students", fieldMapping: input.fieldMapping ?? {}, schedule: input.schedule ?? null, credentialsCiphertext, createdBy: actorId });
  }

  async updateConnector(actorId: number, scope: SisUserScope, id: number, patch: SisConnectorPatch): Promise<Result<SisConnector>> {
    void actorId;
    const current = await this.connector(scope, id);
    if (!current.ok) return current;
    const effectiveProvider = patch.provider ?? current.value.provider;
    const effectiveBaseUrl = patch.baseUrl !== undefined ? patch.baseUrl : current.value.baseUrl;
    if (effectiveProvider === "generic_rest" && !effectiveBaseUrl) return ErrCode(MessageCode.INVALID_REQUEST);
    let credentialsCiphertext: string | null | undefined;
    if (patch.credentials !== undefined) {
      try { credentialsCiphertext = encryptSisCredentials(patch.credentials); } catch (error) { return ErrCodeFrom(MessageCode.SERVICE_NOT_CONFIGURED, error); }
    }
    const facultyId = this.facultyId(scope)!;
    const result = await this.repo.updateConnector(id, facultyId, { name: patch.name?.trim(), provider: patch.provider, baseUrl: patch.baseUrl, endpointPath: patch.endpointPath?.trim(), fieldMapping: patch.fieldMapping, schedule: patch.schedule, credentialsCiphertext, isActive: patch.isActive });
    if (!result.ok) return result;
    return result.value ? Ok(result.value) : ErrCode(MessageCode.RESOURCE_NOT_FOUND);
  }

  async deleteConnector(scope: SisUserScope, id: number): Promise<Result<void>> {
    const current = await this.connector(scope, id);
    if (!current.ok) return current;
    const deleted = await this.repo.deleteConnector(id, this.facultyId(scope)!);
    if (!deleted.ok) return deleted;
    return deleted.value ? Ok(undefined) : ErrCode(MessageCode.RESOURCE_NOT_FOUND);
  }

  async testConnection(scope: SisUserScope, id: number, request: SisSyncRequest = {}): Promise<Result<{ ok: true; studentCount: number; cursor: string | null }>> {
    const current = await this.connector(scope, id);
    if (!current.ok) return current;
    const adapter = this.adapter(current.value, request);
    if (!adapter.ok) return adapter;
    try {
      const page = await adapter.value.test();
      await this.repo.markTested(id, this.facultyId(scope)!, null);
      return Ok({ ok: true, studentCount: page.students.length, cursor: page.cursor });
    } catch (error) {
      await this.repo.markTested(id, this.facultyId(scope)!, error instanceof Error ? error.message.slice(0, 500) : "connection_failed");
      return ErrCodeFrom(MessageCode.SERVICE_UNAVAILABLE, error);
    }
  }

  private async findLocalStudent(connector: SisConnector, incoming: SisStudentRecord): Promise<Result<Student | null>> {
    const mapped = await this.repo.findMapping(connector.id, "student", incoming.externalId);
    if (!mapped.ok) return mapped;
    if (mapped.value) {
      const local = await this.students.findById(mapped.value.localId);
      if (!local.ok && local.error.code !== MessageCode.STUDENT_NOT_FOUND) return local;
      return local.ok ? Ok(local.value) : Ok(null);
    }
    const byEmail = await this.students.findByEmail(incoming.email);
    if (!byEmail.ok) return byEmail;
    if (byEmail.value) return Ok(byEmail.value);
    return this.students.findByIndexNumber(incoming.smer, incoming.indexNumber, incoming.enrollmentYear);
  }

  private async prepare(connector: SisConnector, request: SisSyncRequest): Promise<Result<{ page: SisRosterPage; plan: Plan[] }>> {
    const adapter = this.adapter(connector, request);
    if (!adapter.ok) return adapter;
    let page: SisRosterPage;
    try { page = await adapter.value.fetch(request.since ?? connector.cursor); } catch (error) { return ErrCodeFrom(MessageCode.SERVICE_UNAVAILABLE, error); }
    const plan: Plan[] = [];
    for (const incoming of page.students) {
      const localResult = await this.findLocalStudent(connector, incoming);
      if (!localResult.ok) return localResult;
      const local = localResult.value;
      if (local && local.facultyId !== connector.facultyId) {
        plan.push({ entityType: "student", externalId: incoming.externalId, action: "conflict", localId: local.id, details: { incoming, current: studentSnapshot(local) }, error: "student_belongs_to_another_faculty" });
        continue;
      }
      const details = { incoming, current: local ? studentSnapshot(local) : null };
      plan.push({ entityType: "student", externalId: incoming.externalId, action: local ? "update" : "create", localId: local?.id ?? null, details });
      for (const enrollment of incoming.enrollments ?? []) plan.push(await this.planEnrollment(connector, incoming.externalId, local?.id ?? null, enrollment));
    }
    return Ok({ page, plan });
  }

  private async planEnrollment(connector: SisConnector, studentExternalId: string, studentId: number | null, enrollment: SisEnrollmentRecord): Promise<Plan> {
    let subjectId = enrollment.subjectId;
    if (!subjectId && enrollment.subjectExternalId) {
      const mapped = await this.repo.findMapping(connector.id, "subject", enrollment.subjectExternalId);
      subjectId = mapped.ok ? mapped.value?.localId : undefined;
    }
    if (!subjectId) return { entityType: "enrollment", externalId: `${studentExternalId}:${enrollment.externalId}`, action: "conflict", localId: null, details: { studentExternalId, enrollment }, error: "subject_mapping_required" };
    const faculty = await this.subjects.findFacultyIdById(subjectId);
    if (!faculty.ok || faculty.value !== connector.facultyId) return { entityType: "enrollment", externalId: `${studentExternalId}:${enrollment.externalId}`, action: "conflict", localId: subjectId, details: { studentExternalId, enrollment }, error: "subject_not_in_faculty" };
    if (!studentId) return { entityType: "enrollment", externalId: `${studentExternalId}:${enrollment.externalId}`, action: "enroll", localId: subjectId, details: { studentExternalId, enrollment, studentId: null, subjectId } };
    const existing = await this.enrollments.findEnrollment(studentId, subjectId);
    if (!existing.ok) return { entityType: "enrollment", externalId: `${studentExternalId}:${enrollment.externalId}`, action: "error", localId: subjectId, details: { studentExternalId, enrollment }, error: "enrollment_lookup_failed" };
    return { entityType: "enrollment", externalId: `${studentExternalId}:${enrollment.externalId}`, action: existing.value ? "skip" : "enroll", localId: subjectId, details: { studentExternalId, enrollment, studentId, subjectId } };
  }

  async preview(scope: SisUserScope, id: number, request: SisSyncRequest): Promise<Result<SisPreview>> {
    const current = await this.connector(scope, id);
    if (!current.ok) return current;
    const prepared = await this.prepare(current.value, request);
    if (!prepared.ok) return prepared;
    return Ok({ connectorId: id, cursorAfter: prepared.value.page.cursor, counts: counts(prepared.value.plan), items: prepared.value.plan.map(({ entityType, externalId, action, details, error }) => ({ entityType, externalId, action, details, ...(error ? { error } : {}) })) });
  }

  async run(actorId: number, scope: SisUserScope, id: number, request: SisSyncRequest): Promise<Result<SisRunDetails>> {
    const current = await this.connector(scope, id);
    if (!current.ok) return current;
    const prepared = await this.prepare(current.value, request);
    if (!prepared.ok) return prepared;
    const createdRun = await this.repo.createRun({ connectorId: id, triggeredBy: actorId, mode: "apply", cursorBefore: current.value.cursor });
    if (!createdRun.ok) return createdRun;
    const run = createdRun.value;
    const outcomes: Plan[] = [];
    const studentIds = new Map<string, number>();
    for (const plan of prepared.value.plan.filter((item) => item.entityType === "student")) {
      const incoming = plan.details.incoming as SisStudentRecord;
      if (plan.action === "conflict") { outcomes.push(plan); await this.repo.createConflict({ connectorId: id, runId: run.id, entityType: "student", externalId: plan.externalId, localId: plan.localId, reason: plan.error ?? "conflict", incoming: plan.details, current: plan.details.current as Record<string, unknown> | null }); continue; }
      if (plan.action === "update" && plan.localId) {
        const local = await this.students.findById(plan.localId);
        if (!local.ok) { outcomes.push({ ...plan, action: "error", error: "student_lookup_failed" }); continue; }
        if (local.value.facultyId !== current.value.facultyId) { outcomes.push({ ...plan, action: "conflict", error: "student_belongs_to_another_faculty" }); continue; }
        Object.assign(local.value, { firstName: incoming.firstName, lastName: incoming.lastName, email: incoming.email, smer: incoming.smer, indexNumber: incoming.indexNumber, enrollmentYear: incoming.enrollmentYear, grupa: incoming.grupa, isActive: incoming.active !== false ? true : local.value.isActive });
        const updated = await this.students.update(local.value);
        if (!updated.ok) { outcomes.push({ ...plan, action: "error", error: "student_update_failed" }); continue; }
        studentIds.set(plan.externalId, updated.value.id); await this.repo.upsertMapping(id, "student", plan.externalId, updated.value.id); outcomes.push(plan); continue;
      }
      const faculty = await this.faculties.findById(current.value.facultyId);
      if (!faculty.ok || !faculty.value) { outcomes.push({ ...plan, action: "error", error: "faculty_not_found" }); continue; }
      const created = await this.students.save({ firstName: incoming.firstName, lastName: incoming.lastName, email: incoming.email, smer: incoming.smer, indexNumber: incoming.indexNumber, enrollmentYear: incoming.enrollmentYear, grupa: incoming.grupa ?? null, passwordHash: UNUSABLE_PASSWORD_HASH, isApproved: true, isActive: incoming.active !== false, universityId: faculty.value.universityId, facultyId: current.value.facultyId, allowDuplicateIndex: false });
      if (!created.ok) { outcomes.push({ ...plan, action: "error", error: "student_create_failed" }); continue; }
      studentIds.set(plan.externalId, created.value.id); await this.repo.upsertMapping(id, "student", plan.externalId, created.value.id); outcomes.push({ ...plan, localId: created.value.id });
    }
    for (const plan of prepared.value.plan.filter((item) => item.entityType === "enrollment")) {
      const studentExternalId = String(plan.details.studentExternalId ?? "");
      const studentId = studentIds.get(studentExternalId) ?? Number(plan.details.studentId);
      if (plan.action === "conflict" || plan.action === "skip") { outcomes.push(plan); if (plan.action === "conflict") await this.repo.createConflict({ connectorId: id, runId: run.id, entityType: "enrollment", externalId: plan.externalId, localId: plan.localId, reason: plan.error ?? "conflict", incoming: plan.details, current: null }); continue; }
      if (plan.action !== "enroll" || !studentId || !plan.localId) { outcomes.push({ ...plan, action: "error", error: "enrollment_target_missing" }); continue; }
      const enrolled = await this.enrollments.enrollStudent(studentId, plan.localId);
      outcomes.push(enrolled.ok ? { ...plan, localId: plan.localId } : { ...plan, action: "error", error: "enrollment_write_failed" });
    }
    const finalCounts = counts(outcomes);
    const status: SisSyncRun["status"] = (finalCounts.conflict ?? 0) + (finalCounts.error ?? 0) > 0 ? "partial" : "completed";
    const updatedRun = await this.repo.updateRun(run.id, { status, cursorAfter: prepared.value.page.cursor, counts: finalCounts, completedAt: new Date(), error: status === "partial" ? "one_or_more_items_failed" : null });
    await this.repo.markRun(id, current.value.facultyId, prepared.value.page.cursor, status === "partial" ? "one_or_more_items_failed" : null);
    const inserted = await this.repo.insertItems(outcomes.map((item) => ({ runId: run.id, entityType: item.entityType, externalId: item.externalId, action: item.action, localId: item.localId, details: item.details, error: item.error ?? null })));
    if (!updatedRun.ok) return updatedRun;
    if (!inserted.ok) return inserted;
    return Ok({ run: updatedRun.value ?? run, items: inserted.value });
  }

  listMappings(scope: SisUserScope, id: number): Promise<Result<SisExternalMapping[]>> { return this.connector(scope, id).then((result) => result.ok ? this.repo.listMappings(id) : result); }
  async upsertMapping(scope: SisUserScope, id: number, input: { entityType: "student" | "subject"; externalId: string; localId: number }): Promise<Result<SisExternalMapping>> { const current = await this.connector(scope, id); if (!current.ok) return current; if (!input.externalId.trim() || input.localId < 1) return ErrCode(MessageCode.INVALID_REQUEST); if (input.entityType === "student") { const student = await this.students.findById(input.localId); if (!student.ok || student.value.facultyId !== current.value.facultyId) return ErrCode(MessageCode.ACCESS_DENIED); } else { const faculty = await this.subjects.findFacultyIdById(input.localId); if (!faculty.ok || faculty.value !== current.value.facultyId) return ErrCode(MessageCode.ACCESS_DENIED); } return this.repo.upsertMapping(id, input.entityType, input.externalId.trim(), input.localId); }
  listRuns(scope: SisUserScope, id: number): Promise<Result<SisSyncRun[]>> { return this.connector(scope, id).then((result) => result.ok ? this.repo.listRuns(id, 50) : result); }
  async getRun(scope: SisUserScope, id: number, runId: number): Promise<Result<SisRunDetails>> { const current = await this.connector(scope, id); if (!current.ok) return current; const run = await this.repo.getRun(runId, id); if (!run.ok) return run; if (!run.value) return ErrCode(MessageCode.RESOURCE_NOT_FOUND); const items = await this.repo.listItems(runId); if (!items.ok) return items; return Ok({ run: run.value, items: items.value }); }
  listConflicts(scope: SisUserScope, id: number, status?: "open" | "resolved" | "ignored"): Promise<Result<SisSyncConflict[]>> { return this.connector(scope, id).then((result) => result.ok ? this.repo.listConflicts(id, status) : result); }
  async resolveConflict(actorId: number, scope: SisUserScope, id: number, conflictId: number, status: "resolved" | "ignored"): Promise<Result<SisSyncConflict>> { const current = await this.connector(scope, id); if (!current.ok) return current; const result = await this.repo.resolveConflict(conflictId, id, status, actorId); if (!result.ok) return result; return result.value ? Ok(result.value) : ErrCode(MessageCode.RESOURCE_NOT_FOUND); }
}
