import { test } from "node:test";
import assert from "node:assert/strict";

import { Subject } from "../src/Domain/models/Subject";
import { Ok } from "../src/shared/result";
import type { Result } from "../src/shared/result";

// The service's module graph reaches config that requires this at load time, and `import` is
// hoisted above any assignment, so the service is loaded lazily once the env is set.
process.env.JWT_SECRET ??= "test-secret";

/**
 * Per-subject rotating-QR cadence (`subjects.qr_rotate_interval_sec`).
 *
 * Three things matter here and each has its own block below:
 *   1. Bounds — an interval outside 10..300s is either unscannable in a real room or
 *      long enough to defeat rotation entirely, so neither the edge nor the service
 *      may let one through.
 *   2. Ownership — the cadence is scoped by the JWT assistant id, so an assistant who
 *      does not own the subject must not be able to retune someone else's room.
 *   3. Backward compatibility — a subject that never sets a value must keep the exact
 *      cadence it had before the column existed.
 */

const OWNER_ID = 7;
const INTRUDER_ID = 99;
const SUBJECT_ID = 10;

async function loadService() {
  return (await import("../src/Application/services/subject/SubjectBaseService")).SubjectBaseService;
}

function makeSubject(overrides: Partial<Subject> = {}): Subject {
  const s = new Subject();
  s.id = SUBJECT_ID;
  s.name = "Operativni sistemi";
  s.code = "OS101";
  s.academicYear = "2025/2026";
  s.sortOrder = 0;
  s.absenceThreshold = 5;
  s.sessionTypeLimits = {};
  s.weeklyHours = {};
  s.minAttendancePct = null;
  s.qrRotateIntervalSec = null;
  s.isActive = true;
  s.allowSelfEnrollment = false;
  s.enrollCode = null;
  s.smer = "PR";
  s.createdAt = new Date("2026-01-01T00:00:00.000Z");
  s.departmentId = null;
  s.studyProgramId = null;
  return Object.assign(s, overrides);
}

/**
 * Builds the service with just enough of each collaborator for `update()`.
 * `ownerId` decides who `hasAccess` recognises, which is what the ownership tests flip.
 */
function buildService(opts: { ownerId?: number; subject?: Subject } = {}) {
  const ownerId = opts.ownerId ?? OWNER_ID;
  const stored = opts.subject ?? makeSubject();
  let saved: Subject | undefined;

  const subjectRepo = {
    findById: async (): Promise<Result<Subject | null>> => Ok(stored),
    findByNameCodeYear: async (): Promise<Result<Subject | null>> => Ok(null),
    findAllByAssistant: async (): Promise<Result<Subject[]>> => Ok([stored]),
    save: async (data: Partial<Subject>): Promise<Result<Subject>> => {
      saved = makeSubject(data);
      return Ok(saved);
    },
    update: async (subject: Subject): Promise<Result<Subject>> => {
      saved = subject;
      return Ok(subject);
    },
  };

  const assistantRepo = {
    findById: async () => Ok({ id: ownerId }),
  };

  const subjectAssistantRepo = {
    // Ownership is decided purely by the assistant id the service was handed, which the
    // route derives from the JWT — never from the request body.
    hasAccess: async (assistantId: number): Promise<Result<boolean>> => Ok(assistantId === ownerId),
    assign: async () => Ok(undefined),
  };

  const planDefinitionService = {
    getPlanByName: async () => Ok({ maxSubjects: null }),
  };

  return {
    stored,
    getSaved: () => saved,
    build: async () => {
      const SubjectBaseService = await loadService();
      return new SubjectBaseService(
        subjectRepo as never,
        assistantRepo as never,
        subjectAssistantRepo as never,
        planDefinitionService as never,
      );
    },
  };
}

// ── Bounds (Zod, at the edge) ─────────────────────────────────────────────────

test("qrRotateIntervalSec: the edge schema accepts the documented bounds and the null clear", async () => {
  const { updateSubjectSchema } = await import("../src/presentation/schemas/subject/subjectSchemas");

  for (const value of [10, 30, 120, 300, null]) {
    const parsed = updateSubjectSchema.safeParse({ qrRotateIntervalSec: value });
    assert.equal(parsed.success, true, `expected ${String(value)} to be accepted`);
  }
});

test("qrRotateIntervalSec: the edge schema rejects intervals outside 10..300s", async () => {
  const { updateSubjectSchema } = await import("../src/presentation/schemas/subject/subjectSchemas");

  // 9s: below the floor, the token can roll while a phone camera is still focusing.
  // 301s: past the ceiling, it outlives the session and degrades to a static code.
  // 30.5 / "30": a non-integer or a string is not a second count we will store.
  for (const value of [0, -1, 9, 301, 3600, 30.5, "30"]) {
    const parsed = updateSubjectSchema.safeParse({ qrRotateIntervalSec: value });
    assert.equal(parsed.success, false, `expected ${String(value)} to be rejected`);
  }
});

test("qrRotateIntervalSec: the schema's inlined bounds stay in sync with shared/config", async () => {
  // subjectSchemas.ts deliberately duplicates the bounds rather than importing config
  // (config reads required env at load time and would break standalone OpenAPI generation).
  // This test is what keeps the duplicate honest.
  const { QR_ROTATE_INTERVAL_MIN_SEC, QR_ROTATE_INTERVAL_MAX_SEC } = await import("../src/shared/config");
  const { updateSubjectSchema } = await import("../src/presentation/schemas/subject/subjectSchemas");

  assert.equal(updateSubjectSchema.safeParse({ qrRotateIntervalSec: QR_ROTATE_INTERVAL_MIN_SEC }).success, true);
  assert.equal(updateSubjectSchema.safeParse({ qrRotateIntervalSec: QR_ROTATE_INTERVAL_MAX_SEC }).success, true);
  assert.equal(updateSubjectSchema.safeParse({ qrRotateIntervalSec: QR_ROTATE_INTERVAL_MIN_SEC - 1 }).success, false);
  assert.equal(updateSubjectSchema.safeParse({ qrRotateIntervalSec: QR_ROTATE_INTERVAL_MAX_SEC + 1 }).success, false);
});

// ── Bounds (service, defence in depth) ────────────────────────────────────────

test("qrRotateIntervalSec: the service clamps a value that bypassed the edge schema", async () => {
  const harness = buildService();
  const service = await harness.build();

  // Simulates a non-HTTP caller (import/seed/admin tooling) handing over an out-of-range
  // value: the service must not persist it verbatim.
  const tooFast = await service.update(OWNER_ID, SUBJECT_ID, { qrRotateIntervalSec: 1 });
  assert.equal(tooFast.ok, true);
  assert.equal(harness.getSaved()?.qrRotateIntervalSec, 10);

  const tooSlow = await service.update(OWNER_ID, SUBJECT_ID, { qrRotateIntervalSec: 99_999 });
  assert.equal(tooSlow.ok, true);
  assert.equal(harness.getSaved()?.qrRotateIntervalSec, 300);
});

test("qrRotateIntervalSec: the service stores an in-range value unchanged", async () => {
  const harness = buildService();
  const service = await harness.build();

  const result = await service.update(OWNER_ID, SUBJECT_ID, { qrRotateIntervalSec: 45 });

  assert.equal(result.ok, true);
  assert.equal(harness.getSaved()?.qrRotateIntervalSec, 45);
});

test("qrRotateIntervalSec: null clears the override back to the global default", async () => {
  const harness = buildService({ subject: makeSubject({ qrRotateIntervalSec: 120 }) });
  const service = await harness.build();

  const result = await service.update(OWNER_ID, SUBJECT_ID, { qrRotateIntervalSec: null });

  assert.equal(result.ok, true);
  assert.equal(harness.getSaved()?.qrRotateIntervalSec, null);
});

test("qrRotateIntervalSec: omitting the field leaves an existing override untouched", async () => {
  const harness = buildService({ subject: makeSubject({ qrRotateIntervalSec: 60 }) });
  const service = await harness.build();

  // A rename must not silently reset an unrelated setting.
  const result = await service.update(OWNER_ID, SUBJECT_ID, { name: "Renamed" });

  assert.equal(result.ok, true);
  assert.equal(harness.getSaved()?.qrRotateIntervalSec, 60);
});

// ── Ownership (scoped from the JWT, never the body) ───────────────────────────

test("qrRotateIntervalSec: an assistant who does not own the subject cannot retune it", async () => {
  const harness = buildService({ ownerId: OWNER_ID, subject: makeSubject({ qrRotateIntervalSec: 60 }) });
  const service = await harness.build();

  // The intruder forges a foreign subject id. `assistantId` comes from the verified JWT,
  // so `hasAccess` rejects the pair and nothing is written.
  const result = await service.update(INTRUDER_ID, SUBJECT_ID, { qrRotateIntervalSec: 10 });

  assert.equal(result.ok, false);
  assert.equal(harness.getSaved(), undefined, "no write may reach the repository");
  assert.equal(harness.stored.qrRotateIntervalSec, 60, "the owner's setting is unchanged");
});

// ── Backward compatibility (resolution to an effective cadence) ───────────────

test("qrRotateIntervalSec: a subject with no override resolves to the global default", async () => {
  const { resolveRotateIntervalSeconds } = await import("../src/Application/services/session/sessionShared");
  const { QR_ROTATE_INTERVAL_SEC } = await import("../src/shared/config");

  const session = { subject: makeSubject({ qrRotateIntervalSec: null }) };

  // 30s is the value the web client hardcoded before this feature, so every pre-existing
  // subject must keep exactly that cadence on deploy.
  assert.equal(QR_ROTATE_INTERVAL_SEC, 30);
  assert.equal(resolveRotateIntervalSeconds(session as never), QR_ROTATE_INTERVAL_SEC);
});

test("qrRotateIntervalSec: a subject with an override resolves to that override", async () => {
  const { resolveRotateIntervalSeconds } = await import("../src/Application/services/session/sessionShared");

  const session = { subject: makeSubject({ qrRotateIntervalSec: 15 }) };

  assert.equal(resolveRotateIntervalSeconds(session as never), 15);
});

test("qrRotateIntervalSec: resolution re-clamps a stale out-of-range row", async () => {
  const { resolveRotateIntervalSeconds } = await import("../src/Application/services/session/sessionShared");

  // A row written before the bounds existed (or by direct SQL) must still yield a usable
  // cadence rather than propagating a broken interval to the client.
  assert.equal(resolveRotateIntervalSeconds({ subject: makeSubject({ qrRotateIntervalSec: 2 }) } as never), 10);
  assert.equal(resolveRotateIntervalSeconds({ subject: makeSubject({ qrRotateIntervalSec: 9999 }) } as never), 300);
});
