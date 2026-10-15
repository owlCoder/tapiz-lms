import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcrypt";
import type Redis from "ioredis";

import type { IStudentBaseRepository } from "../src/Domain/repositories/student/IStudentBaseRepository";
import type {
  IEmailService,
  StudentCredentialsRecipient,
} from "../src/Domain/ports/IEmailService";
import type { Student } from "../src/Domain/models/Student";

// `shared/config` throws at import time when these are unset, so every src/ module is pulled in
// through `load()` below rather than a top-level import — the same deferral the other
// service/route tests use.
process.env.JWT_SECRET = "test-secret";
process.env.CLIENT_URL = " https://lms.test/, https://preview.lms.test";

async function load() {
  const mod = await import(
    "../src/Application/services/admin/student_import/StudentImportService"
  );
  const { setValkeyClient } = await import("../src/Infrastructure/cache/valkeyClient");
  return { ...mod, setValkeyClient };
}

/*
 * These tests pin the roster import's cost profile, not just its output. The regression they guard
 * against is a per-row `bcrypt.hash` reappearing in the commit path: bcrypt (native or otherwise)
 * is CPU-bound work, so N hashes at import time would either serialise on the main thread or
 * saturate the threadpool, blowing the 60s `maxDuration` *after* the students have been committed.
 */

// ── fakes ────────────────────────────────────────────────────────────────────

interface CapturedSetex {
  key: string;
  ttl: number;
  value: string;
}

/** Records every pipelined `setex`, mirroring ioredis' `[err, result][]` exec() shape. */
function fakeValkey(captured: CapturedSetex[]) {
  return {
    pipeline: () => {
      const queued: CapturedSetex[] = [];
      const chainable = {
        setex(key: string, ttl: number, value: string) {
          queued.push({ key, ttl, value });
          return chainable;
        },
        exec: async () => {
          captured.push(...queued);
          return queued.map(() => [null, "OK"] as [null, string]);
        },
      };
      return chainable;
    },
  };
}

function csvFor(rowCount: number): string {
  const header = "firstName,lastName,email,smer,indexNumber,enrollmentYear,grupa";
  const rows = Array.from(
    { length: rowCount },
    (_, i) => `Ime${i},Prezime${i},student${i}@student.ac.rs,PR,${i + 1},2024,1`,
  );
  return [header, ...rows].join("\n");
}

function fakeStudentRepo(): IStudentBaseRepository {
  return {
    findExistingIdentities: async () => ({
      ok: true as const,
      value: { emails: new Set<string>(), indexKeys: new Set<string>() },
    }),
    saveMany: async (rows: Partial<Student>[]) => ({
      ok: true as const,
      value: rows.map((r, i) => ({ ...r, id: i + 1 })) as Student[],
    }),
  } as unknown as IStudentBaseRepository;
}

function fakeEmailService(sink: StudentCredentialsRecipient[]): IEmailService {
  return {
    sendStudentCredentialsBatch: async (recipients: StudentCredentialsRecipient[]) => {
      sink.push(...recipients);
      return { sent: recipients.length, failed: [] };
    },
  } as unknown as IEmailService;
}

// ── bcrypt spy ───────────────────────────────────────────────────────────────

const realHash = bcrypt.hash;
let hashCalls = 0;

beforeEach(() => {
  hashCalls = 0;
  // Counting spy that still performs a real hash, so a reverted fix stays slow (and red on the
  // timing assertion) rather than being silently accelerated by the spy itself.
  (bcrypt as { hash: typeof bcrypt.hash }).hash = ((...args: Parameters<typeof bcrypt.hash>) => {
    hashCalls++;
    return (realHash as (...a: Parameters<typeof bcrypt.hash>) => Promise<string>)(...args);
  }) as typeof bcrypt.hash;
});

afterEach(async () => {
  (bcrypt as { hash: typeof bcrypt.hash }).hash = realHash;
  const { setValkeyClient } = await load();
  setValkeyClient(null);
});

// ── (a) no hashing during import ─────────────────────────────────────────────

test("commit hashes zero passwords, whatever the row count", async () => {
  const { StudentImportService, setValkeyClient } = await load();
  const captured: CapturedSetex[] = [];
  setValkeyClient(fakeValkey(captured) as unknown as Redis);
  const service = new StudentImportService(fakeStudentRepo(), fakeEmailService([]));

  const result = await service.commit(csvFor(50), 1, 2);

  assert.equal(result.ok, true);
  assert.equal(hashCalls, 0, "the import must not call bcrypt.hash at all");
});

// ── (b) the stored placeholder cannot authenticate ───────────────────────────

test("the stored password value cannot authenticate", async () => {
  const { StudentImportService, UNUSABLE_PASSWORD_HASH, setValkeyClient } = await load();
  const captured: CapturedSetex[] = [];
  setValkeyClient(fakeValkey(captured) as unknown as Redis);
  let savedRows: Partial<Student>[] = [];
  const repo = fakeStudentRepo();
  const inner = repo.saveMany.bind(repo);
  repo.saveMany = async (rows) => {
    savedRows = rows;
    return inner(rows);
  };
  const service = new StudentImportService(repo, fakeEmailService([]));

  await service.commit(csvFor(3), 1, 2);

  assert.equal(savedRows.length, 3);
  for (const row of savedRows) {
    assert.equal(row.passwordHash, UNUSABLE_PASSWORD_HASH);
  }

  // Nothing authenticates against it — not the empty string, not the sentinel itself, and not a
  // guess at the shape of a real hash. bcrypt.compare returns false rather than throwing.
  const stored = savedRows[0]?.passwordHash as string;
  for (const guess of ["", " ", UNUSABLE_PASSWORD_HASH, "password", "!no-login", "$2b$10$x"]) {
    assert.equal(
      await bcrypt.compare(guess, stored),
      false,
      `"${guess}" must not authenticate against the placeholder`,
    );
  }
  // And it is not a well-formed bcrypt digest in the first place, which is what makes the above
  // true by construction rather than by luck.
  assert.equal(/^\$2[aby]\$/.test(stored), false, "placeholder must not be a bcrypt digest");
});

// ── (c) one long-lived token per created student ─────────────────────────────

test("a set-password token is minted per created student with a 7-day TTL", async () => {
  const { StudentImportService, setValkeyClient } = await load();
  const captured: CapturedSetex[] = [];
  setValkeyClient(fakeValkey(captured) as unknown as Redis);
  const mails: StudentCredentialsRecipient[] = [];
  const service = new StudentImportService(fakeStudentRepo(), fakeEmailService(mails));

  await service.commit(csvFor(5), 1, 2);

  assert.equal(captured.length, 5, "one token per created student");

  const SEVEN_DAYS = 7 * 24 * 60 * 60;
  const tokens = new Set<string>();
  for (const entry of captured) {
    assert.equal(entry.ttl, SEVEN_DAYS, "import tokens outlive the 30 min self-service reset TTL");
    // Same key/value shape as StudentAccountService.requestPasswordReset, so the existing
    // confirmPasswordReset redeems these unchanged.
    assert.match(entry.key, /^pwd-reset:/);
    const payload = JSON.parse(entry.value) as { email: string; role: string };
    assert.equal(payload.role, "student");
    assert.match(payload.email, /@student\.ac\.rs$/);
    tokens.add(entry.key);
  }
  assert.equal(tokens.size, 5, "tokens must be distinct");

  // Each student is mailed their own link, not a password.
  assert.equal(mails.length, 5);
  for (const mail of mails) {
    assert.match(mail.temporaryPassword, /^https:\/\/lms\.test\/reset-password\?token=/);
    const token = mail.temporaryPassword.split("token=")[1] as string;
    assert.ok(tokens.has(`pwd-reset:${token}`), "the mailed token must be one that was stored");
  }
});

test("token writes go out in a single pipeline, not one round trip per student", async () => {
  const { StudentImportService, MAX_IMPORT_ROWS, setValkeyClient } = await load();
  const captured: CapturedSetex[] = [];
  let pipelines = 0;
  const base = fakeValkey(captured);
  setValkeyClient({
    pipeline: () => {
      pipelines++;
      return base.pipeline();
    },
  } as unknown as Redis);
  const service = new StudentImportService(fakeStudentRepo(), fakeEmailService([]));

  await service.commit(csvFor(MAX_IMPORT_ROWS), 1, 2);

  assert.equal(captured.length, MAX_IMPORT_ROWS);
  assert.equal(pipelines, 1, "300 setex calls must cost one round trip, not 300");
});

// ── (d) a max-size import stays inside the invocation budget ─────────────────

test("an import of MAX_IMPORT_ROWS rows completes well inside the 60s maxDuration", async () => {
  const { StudentImportService, MAX_IMPORT_ROWS, setValkeyClient } = await load();
  const captured: CapturedSetex[] = [];
  setValkeyClient(fakeValkey(captured) as unknown as Redis);
  const service = new StudentImportService(fakeStudentRepo(), fakeEmailService([]));

  const started = Date.now();
  const result = await service.commit(csvFor(MAX_IMPORT_ROWS), 1, 2);
  const elapsedMs = Date.now() - started;

  assert.equal(result.ok, true);
  assert.equal(hashCalls, 0);
  /*
   * The old implementation measured ~20s here for 300 rows (50 hashes @ rounds=10 = 3350ms on this
   * machine, extrapolated), on a dev CPU faster than Vercel's shared vCPU. 2s is far below that and
   * far above what the remaining pure-string work needs, so this fails loudly if hashing returns
   * without being brittle about machine speed. I/O is faked, so this measures CPU only.
   */
  assert.ok(
    elapsedMs < 2000,
    `${MAX_IMPORT_ROWS}-row import took ${elapsedMs}ms; expected < 2000ms (bcrypt is back?)`,
  );
});

// ── degraded Valkey ──────────────────────────────────────────────────────────

test("a Valkey outage still creates the students and mails a recovery link", async () => {
  const { StudentImportService, setValkeyClient } = await load();
  setValkeyClient({
    pipeline: () => {
      throw new Error("Connection is closed.");
    },
  } as unknown as Redis);
  const mails: StudentCredentialsRecipient[] = [];
  const service = new StudentImportService(fakeStudentRepo(), fakeEmailService(mails));

  const result = await service.commit(csvFor(2), 1, 2);

  // The accounts are committed before tokens are minted; failing the import here would report a
  // rollback that did not happen.
  assert.equal(result.ok, true);
  assert.equal(mails.length, 2);
  for (const mail of mails) {
    assert.equal(mail.temporaryPassword, "https://lms.test/forgot-password");
  }
});
