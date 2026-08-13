import { test } from "node:test";
import assert from "node:assert/strict";
import type { AttemptFocusEvent, AttemptFocusEventKind } from "../src/Domain/dto/knowledge/AttemptFocusEvent";

process.env.JWT_SECRET = "test-secret";

/**
 * Lockdown mode (#41) — focus-loss recording.
 *
 * The feature's whole value depends on the record being trustworthy and on it never interfering
 * with the exam, so these tests pin exactly two things:
 *   1. What the SERVICE controls: timestamps are server-assigned, durations are clamped, batches
 *      are bounded. A client cannot write fiction into what an assistant reads as evidence.
 *   2. What the feature must NOT do: no auto-submit, no blocking, no branching on the count.
 *
 * The SQL that appends and caps the list is verified separately against a real database (the
 * `jsonb_agg`/`ORDINALITY` expression cannot be exercised by a fake); here the repository is a spy
 * so the service's normalisation is visible on its own.
 */

interface Captured {
  attemptId?: number;
  studentId?: number;
  events?: AttemptFocusEvent[];
  countIncrement?: number;
  maxEvents?: number;
  calls: number;
}

async function buildService(captured: Captured, recordResult: unknown = { ok: true, value: undefined }) {
  const { QuizAttemptStartService } = await import(
    "../src/Application/services/knowledge/QuizAttemptStartService"
  );
  return new QuizAttemptStartService(
    {} as never,
    {
      recordFocusEvents: async (
        scope: { attemptId: number; studentId: number },
        events: AttemptFocusEvent[],
        countIncrement: number,
        maxEvents: number,
      ) => {
        captured.attemptId = scope.attemptId;
        captured.studentId = scope.studentId;
        captured.events = events;
        captured.countIncrement = countIncrement;
        captured.maxEvents = maxEvents;
        captured.calls++;
        return recordResult;
      },
    } as never,
    {} as never,
    {} as never,
  );
}

const ev = (kind: AttemptFocusEventKind, awayMs?: number | null) => ({ kind, awayMs });

test("focus events: the server assigns `at`, so a client cannot backdate a departure", async () => {
  // The record may be read as evidence about a specific student. A client-supplied timestamp would
  // let a departure be placed inside a minute the student was demonstrably present.
  const captured: Captured = { calls: 0 };
  const service = await buildService(captured);
  const before = Date.now();

  await service.recordFocusEvents({ attemptId: 10, studentId: 3 }, [
    { kind: "window-blur", awayMs: 1200, at: "1999-01-01T00:00:00.000Z" } as never,
  ]);

  const at = Date.parse(captured.events![0].at);
  assert.ok(at >= before && at <= Date.now(), "timestamp must come from the server clock");
  assert.notEqual(captured.events![0].at, "1999-01-01T00:00:00.000Z");
});

test("focus events: successive events in one batch keep a distinct, increasing order", async () => {
  // An alt-tab burst arrives as one request. Sharing a millisecond would make the list unorderable.
  const captured: Captured = { calls: 0 };
  const service = await buildService(captured);

  await service.recordFocusEvents({ attemptId: 10, studentId: 3 }, [
    ev("window-blur", 100), ev("visibility-hidden", 200), ev("fullscreen-exit", 300),
  ]);

  const times = captured.events!.map((e) => Date.parse(e.at));
  assert.deepEqual(times, [...times].sort((a, b) => a - b));
  assert.equal(new Set(times).size, 3, "each event needs its own timestamp");
});

test("focus events: an implausible awayMs is recorded as unknown rather than as a measurement", async () => {
  // `awayMs` can only come from the browser, so it is clamped rather than trusted. Storing a
  // negative or absurd number would read as measured when it is not.
  const captured: Captured = { calls: 0 };
  const service = await buildService(captured);

  await service.recordFocusEvents({ attemptId: 10, studentId: 3 }, [
    ev("window-blur", -5),
    ev("window-blur", Number.NaN),
    ev("window-blur", 99 * 24 * 60 * 60 * 1000),
    ev("window-blur", undefined),
    ev("window-blur", 4500),
  ]);

  const away = captured.events!.map((e) => e.awayMs);
  assert.equal(away[0], null, "negative is not a duration");
  assert.equal(away[1], null, "NaN is not a duration");
  assert.equal(away[2], 24 * 60 * 60 * 1000, "absurd durations clamp to the one-day bound");
  assert.equal(away[3], null, "absent means 'had not returned'");
  assert.equal(away[4], 4500, "a plausible duration is kept exactly");
});

test("focus events: one request cannot write an unbounded batch", async () => {
  const captured: Captured = { calls: 0 };
  const service = await buildService(captured);

  await service.recordFocusEvents({ attemptId: 10, studentId: 3 }, Array.from({ length: 500 }, () => ev("window-blur", 10)));

  assert.ok(captured.events!.length <= 20, `a batch must be bounded, got ${captured.events!.length}`);
});

test("focus events: the counter counts departures reported, not the events that survived the cap", async () => {
  // The bug this pins: the increment used to be derived from the POST-cap array, so a student who
  // left 50 times had it recorded as 20. The stored list is deliberately capped (the JSONB column
  // cannot grow without bound during an exam) but the COUNT is what an assistant reads as evidence
  // about a named student, and an undercount is the wrong direction to fail. The two numbers are
  // therefore decoupled: the list may be trimmed, the count may not.
  const captured: Captured = { calls: 0 };
  const service = await buildService(captured);

  // The route schema admits up to 50 events per request, which is more than the list keeps.
  await service.recordFocusEvents({ attemptId: 10, studentId: 3 }, Array.from({ length: 50 }, () => ev("window-blur", 10)));

  assert.equal(captured.countIncrement, 50, "every reported departure must be counted");
  assert.ok(
    captured.events!.length < captured.countIncrement!,
    "this case is only meaningful while the list is actually capped below the batch size",
  );
});

test("focus events: an ordinary batch counts exactly once per event", async () => {
  // The decoupling must not overshoot either — under the cap, count and list agree.
  const captured: Captured = { calls: 0 };
  const service = await buildService(captured);

  await service.recordFocusEvents({ attemptId: 10, studentId: 3 }, [ev("window-blur", 10), ev("fullscreen-exit", 20)]);

  assert.equal(captured.countIncrement, 2);
  assert.equal(captured.events!.length, 2);
});

test("focus events: an over-long batch keeps its NEWEST events, matching how the row is capped", async () => {
  // The SQL append keeps the newest (`ORDER BY idx DESC LIMIT`) and the column documents itself as
  // "most recent events". The service must trim the same end, or a long burst would store its
  // oldest events and then be re-capped by recency against entries that no longer exist.
  const captured: Captured = { calls: 0 };
  const service = await buildService(captured);

  // Distinguishable head and tail: the first 40 are blurs, the last 10 are fullscreen exits.
  await service.recordFocusEvents({ attemptId: 10, studentId: 3 }, [
    ...Array.from({ length: 40 }, () => ev("window-blur", 10)),
    ...Array.from({ length: 10 }, () => ev("fullscreen-exit", 20)),
  ]);

  const kinds = captured.events!.map((e) => e.kind);
  assert.equal(kinds.filter((k) => k === "fullscreen-exit").length, 10, "the tail of the burst must survive");
  assert.equal(captured.countIncrement, 50, "trimming detail must not change the count");
});

test("focus events: an empty batch is a no-op that never reaches the database", async () => {
  // The client flushes on a timer, so empty flushes are normal and must not cost a round trip —
  // the serverless connection budget is the binding constraint during an exam.
  const captured: Captured = { calls: 0 };
  const service = await buildService(captured);

  const result = await service.recordFocusEvents({ attemptId: 10, studentId: 3 }, []);

  assert.equal(result.ok, true);
  assert.equal(captured.calls, 0);
});

test("focus events: the caller's own student id is passed through, never one from the payload", async () => {
  // Ownership is enforced in SQL, but it can only be enforced on the id the service forwards.
  const captured: Captured = { calls: 0 };
  const service = await buildService(captured);

  await service.recordFocusEvents({ attemptId: 10, studentId: 42 }, [ev("window-blur", 10)]);

  assert.equal(captured.studentId, 42);
  assert.equal(captured.attemptId, 10);
});

test("focus events: a failed write surfaces as an error instead of a false success", async () => {
  // A foreign or already-submitted attempt matches no row; that must not read as 'recorded'.
  const captured: Captured = { calls: 0 };
  const service = await buildService(captured, { ok: false, error: "nope", statusCode: 404 });

  const result = await service.recordFocusEvents({ attemptId: 10, studentId: 3 }, [ev("window-blur", 10)]);

  assert.equal(result.ok, false);
});

test("lockdown is advisory: no code path branches on focusLossCount", async () => {
  // The design rule, pinned as a test because it is the feature's whole ethical premise. A browser
  // cannot tell cheating from an incoming call or a screen reader taking focus, so acting on this
  // automatically would punish the wrong students. If a future change adds an auto-submit or a
  // score penalty keyed on this field, this fails and the decision gets made deliberately.
  const { readFileSync, readdirSync, statSync } = await import("node:fs");
  const { join } = await import("node:path");

  const offenders: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) { walk(full); continue; }
      if (!full.endsWith(".ts")) continue;
      const src = readFileSync(full, "utf8");
      // A comparison or conditional against the counter is what "acting on it" looks like.
      if (/focusLossCount\s*(>=|<=|>|<|===|!==|==|!=)/.test(src)
        || /if\s*\([^)]*focusLossCount/.test(src)) {
        offenders.push(full);
      }
    }
  };
  walk(join(import.meta.dirname, "..", "src"));

  assert.deepEqual(offenders, [], "focusLossCount must stay advisory — nothing may branch on it");
});

test("lockdown: what is recorded actually reaches the assistant's results view", async () => {
  // The gap this closes: the columns were written and read by nothing, so an assistant could turn
  // lockdown on and never see a single recorded departure. A feature that collects data nobody can
  // read is worse than no feature, because it implies oversight that does not exist.
  const { readFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const read = (p: string) => readFileSync(join(import.meta.dirname, "..", p), "utf8");

  // Repository selects them...
  const repo = read("src/Infrastructure/repositories/knowledge/QuizAttemptQueryRepository.ts");
  assert.match(repo, /focusLossCount:\s*quizAttempts\.focusLossCount/, "the submissions query must select the counter");
  assert.match(repo, /focusEvents:\s*quizAttempts\.focusEvents/, "the submissions query must select the events");

  // ...the DTO carries them...
  const dto = read("src/Domain/dto/knowledge/QuizDto.ts");
  assert.match(dto, /StudentAttemptRowDto[\s\S]*?focusLossCount: number;/, "the assistant-facing row DTO must carry the counter");

  // ...and the response schema lets them through `respond()`, which strips undeclared keys.
  const schema = read("src/presentation/contracts/knowledge/knowledgeResponses.ts");
  assert.match(schema, /focusLossCount: z\.int\(\)\.default\(0\)/, "the response schema must declare the counter or respond() strips it");
  assert.match(schema, /focusEvents: z[\s\S]{0,400}?\.default\(\[\]\)/, "the response schema must declare the events");
});
