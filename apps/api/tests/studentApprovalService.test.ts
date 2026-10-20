import { test } from "node:test";
import assert from "node:assert/strict";
import { StudentApprovalService } from "../src/Application/services/student/StudentApprovalService";
import type { IStudentBaseRepository, StudentApprovalOutcome } from "../src/Domain/repositories/student/IStudentBaseRepository";
import type { CreateAuditDto } from "../src/Domain/dto/audit/AuditDto";

function service(outcome: StudentApprovalOutcome) {
  const calls: { repo: unknown[]; audit: CreateAuditDto[] } = { repo: [], audit: [] };
  const repo = {
    approvePending: async (...args: unknown[]) => { calls.repo.push(args); return { ok: true as const, value: outcome }; },
  } as unknown as IStudentBaseRepository;
  const svc = new StudentApprovalService(repo, { log: async (dto: CreateAuditDto) => { calls.audit.push(dto); } } as never);
  return { svc, calls };
}
const actor = { id: 7, role: "faculty_manager" as const, facultyId: 3 };

test("approval: only the selected, de-duplicated ids reach the repository, and each approval is audited", async () => {
  const { svc, calls } = service({ approved: [10, 11], alreadyApproved: [12], outOfScope: [] });
  const result = await svc.approve(actor, [10, 11, 12, 10]);
  assert.deepEqual(result, { ok: true, value: { approved: [10, 11], alreadyApproved: [12] } });
  assert.deepEqual(calls.repo, [[[10, 11, 12], 3, { id: 7, role: "faculty_manager" }]]);
  assert.deepEqual(calls.audit.map((entry) => [entry.entityId, entry.actorId, entry.action]), [[10, 7, "student_approved"], [11, 7, "student_approved"]]);
});

test("approval: one student outside the faculty rejects the whole request without audit entries", async () => {
  const { svc, calls } = service({ approved: [], alreadyApproved: [], outOfScope: [99] });
  const result = await svc.approve(actor, [10, 99]);
  assert.equal(result.ok, false);
  assert.equal(!result.ok && result.statusCode, 403);
  assert.equal(calls.audit.length, 0);
});

test("approval: empty, oversized or malformed selections never reach the repository", async () => {
  const { svc, calls } = service({ approved: [], alreadyApproved: [], outOfScope: [] });
  for (const ids of [[], Array.from({ length: 501 }, (_, i) => i + 1), [0], [1.5]]) {
    assert.equal((await svc.approve(actor, ids)).ok, false);
  }
  assert.equal(calls.repo.length, 0);
});
