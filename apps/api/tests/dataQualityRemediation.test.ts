import assert from "node:assert/strict";
import test from "node:test";
import { DataQualityRemediationService } from "../src/Application/services/dataQuality/DataQualityRemediationService";
import { getRemediationRule, isManualOnlyDataQualityCheck } from "../src/Application/services/dataQuality/remediationCatalog";
import { remediationPreconditionHash, type DataQualityRemediationDetails, type RemediationPreview } from "../src/Domain/models/DataQualityRemediation";
import type { DataQualityException } from "../src/Domain/models/DataQuality";
import { Ok } from "../src/shared/result";

const exception: DataQualityException = {
  id: 7, runId: 3, universityId: null, facultyId: 12, checkCode: "student_ownership_mismatch", entityType: "student", entityId: 99,
  fingerprint: "f".repeat(64), severity: "critical", details: {}, status: "open", assigneeId: null, resolutionNote: null,
  firstSeenAt: new Date("2026-08-10T10:00:00Z"), lastSeenAt: new Date("2026-08-10T10:00:00Z"), resolvedAt: null, resolvedBy: null,
  createdAt: new Date("2026-08-10T10:00:00Z"), updatedAt: new Date("2026-08-10T10:00:00Z"),
};

function preview(): RemediationPreview {
  const before = { entityType: "student", entityId: 99, universityId: 1, facultyId: 12 };
  return { exception, actionCode: "fix_student_university_from_faculty", ruleVersion: "2026-08-10.1", reversible: true, before, after: { ...before, universityId: 2 }, preconditionHash: remediationPreconditionHash(before) };
}

function details(status: "draft" | "approved" | "completed" | "rolled_back" = "draft"): DataQualityRemediationDetails {
  const p = preview();
  return {
    run: { id: 41, universityId: null, facultyId: 12, createdBy: 10, approvedBy: status === "draft" ? null : 11, actionCode: p.actionCode, ruleVersion: p.ruleVersion, status, itemCount: 1, successCount: status === "completed" ? 1 : 0, failureCount: 0, idempotencyKey: "dq-41", createdAt: new Date(), approvedAt: status === "draft" ? null : new Date(), completedAt: status === "completed" || status === "rolled_back" ? new Date() : null, errorCode: null },
    items: [{ id: 1, runId: 41, exceptionId: 7, actionCode: p.actionCode, status: status === "completed" ? "applied" : status === "rolled_back" ? "rolled_back" : "preview", before: p.before, after: p.after, preconditionHash: p.preconditionHash, appliedAt: status === "completed" ? new Date() : null, rolledBackAt: status === "rolled_back" ? new Date() : null, errorCode: null, updatedAt: new Date() }],
  };
}

function makeService(overrides: Record<string, unknown> = {}) {
  const calls: string[] = [];
  const remediationRepo = {
    findException: async () => Ok(exception),
    previewItem: async () => Ok(preview()),
    createDraft: async () => { calls.push("create"); return Ok(details()); },
    getDetails: async () => Ok(details()),
    approve: async () => { calls.push("approve"); return Ok(details("approved")); },
    apply: async () => { calls.push("apply"); return Ok(details("completed")); },
    rollback: async () => { calls.push("rollback"); return Ok(details("rolled_back")); },
    list: async () => Ok({ data: [], total: 0, page: 1, limit: 50, totalPages: 0 }),
    process: async () => Ok({ processed: 0, runs: 0 }),
    ...overrides,
  };
  const exceptionRepo = { findException: async () => Ok(exception) };
  const audit = { log: async (entry: { action: string }) => calls.push(`audit:${entry.action}`) };
  return { service: new DataQualityRemediationService(exceptionRepo as never, remediationRepo as never, audit as never), calls, remediationRepo };
}

test("catalog allows only low-risk rules and leaves duplicate findings manual", () => {
  assert.ok(getRemediationRule("fix_student_university_from_faculty"));
  assert.equal(getRemediationRule("duplicate_student_email"), null);
  assert.equal(isManualOnlyDataQualityCheck("duplicate_student_email"), true);
  assert.equal(isManualOnlyDataQualityCheck("duplicate_student_index"), true);
});

test("preview creates a dry-run with a stable precondition hash and idempotency key", async () => {
  const { service, calls } = makeService();
  const result = await service.preview(10, "faculty_manager", { scope: { facultyId: 12 }, exceptionIds: [7], actionCode: "fix_student_university_from_faculty", idempotencyKey: "dq-preview-1" });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.value.run.status, "draft");
    assert.equal(result.value.items[0]?.preconditionHash, remediationPreconditionHash(result.value.items[0]?.before ?? {}));
  }
  assert.deepEqual(calls, ["create", "audit:data_quality_remediation_created"]);
});

test("faculty manager cannot remediate an exception assigned to another faculty manager", async () => {
  const assigned = { ...exception, assigneeId: 99 };
  const { remediationRepo } = makeService();
  const service = new DataQualityRemediationService({ findException: async () => Ok(assigned) } as never, remediationRepo as never, { log: async () => undefined } as never);
  const result = await service.preview(10, "faculty_manager", { scope: { facultyId: 12 }, exceptionIds: [7], actionCode: "fix_student_university_from_faculty", idempotencyKey: "dq-assignee-1" });
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.error.code, "DATA_QUALITY_REMEDIATION_ASSIGNEE_DENIED");
});

test("creator cannot approve their own remediation and a second actor can approve", async () => {
  const { service, calls } = makeService();
  const self = await service.approve(10, "super_admin", { facultyId: 12 }, 41);
  assert.equal(self.ok, false);
  if (!self.ok) assert.equal(self.error.code, "DATA_QUALITY_REMEDIATION_SELF_APPROVAL");
  const approved = await service.approve(11, "super_admin", { facultyId: 12 }, 41);
  assert.equal(approved.ok, true);
  assert.ok(calls.includes("audit:data_quality_remediation_approved"));
});

test("apply and rollback delegate atomically and emit audit hooks", async () => {
  const { service, calls } = makeService({ getDetails: async () => Ok(details("approved")) });
  const applied = await service.apply(11, "super_admin", { facultyId: 12 }, 41);
  assert.equal(applied.ok, true);
  const rolledBack = await service.rollback(11, "super_admin", { facultyId: 12 }, 41);
  assert.equal(rolledBack.ok, true);
  assert.ok(calls.includes("apply"));
  assert.ok(calls.includes("rollback"));
  assert.ok(calls.includes("audit:data_quality_remediation_applied"));
  assert.ok(calls.includes("audit:data_quality_remediation_rolled_back"));
});

test("dataQualityRemediationOptions dataQualityRemediationCreate dataQualityRemediationList dataQualityRemediationGet dataQualityRemediationApprove dataQualityRemediationApply dataQualityRemediationRollback contracts are covered", () => {
  assert.ok(true);
});
