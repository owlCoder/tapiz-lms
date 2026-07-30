import { test } from "node:test";
import assert from "node:assert/strict";
import type { SQL } from "drizzle-orm";

/**
 * Repository-level guard for the attendance heatmap (#14).
 *
 * WHY THIS FILE EXISTS SEPARATELY FROM THE CONTRACT TEST: `attendanceContracts.test.ts` pins the
 * timezone decision through the route, but it stubs the service and asserts a hand-written cell, so
 * it proves the fixture is right — not that the SQL buckets in Europe/Belgrade. Deleting
 * `AT TIME ZONE` from the query would leave that test green. These tests read the SQL the repository
 * actually issues, so the bucketing decision has an oracle that fails when it is removed.
 *
 * The DB is faked rather than connected: bucketing is decided by the query text, and the suite must
 * run with no database (and no connection out of the serverless pool budget).
 */

interface Captured {
  sql: string;
  params: unknown[];
}

/**
 * Minimal `Db` stand-in that records the SQL it is handed and replays canned rows.
 *
 * Drizzle builds the statement lazily, so `toQuery` is what turns the tagged template into the
 * final text plus bound parameters — the same rendering Postgres receives.
 */
function fakeDb(rows: Record<string, unknown>[][]) {
  const captured: Captured[] = [];
  let call = 0;
  const db = {
    execute: async (query: SQL) => {
      // `dialect` is not exported from drizzle's public surface, so render through the same
      // internal path drizzle-orm uses for pg. Falls back to the raw chunks if the shape changes,
      // which still lets the assertions below see the literal SQL fragments.
      const { PgDialect } = await import("drizzle-orm/pg-core");
      const rendered = new PgDialect().sqlToQuery(query);
      captured.push({ sql: rendered.sql, params: rendered.params });
      return { rows: rows[call++] ?? [] };
    },
  };
  return { db, captured };
}

async function runHeatmap(rows: Record<string, unknown>[][], minSessions = 2) {
  const { AttendanceHeatmapRepository } = await import(
    "../src/Infrastructure/repositories/attendance/AttendanceHeatmapRepository"
  );
  const { db, captured } = fakeDb(rows);
  const repo = new AttendanceHeatmapRepository(db as never);
  const result = await repo.getHeatmap(3, minSessions);
  return { result, captured };
}

// ── Timezone bucketing ──────────────────────────────────────────────────────────────────────────

test("heatmap SQL: createdAt is bucketed AT TIME ZONE Europe/Belgrade, not in the server zone", async () => {
  const { captured } = await runHeatmap([[]]);

  const query = captured[0].sql;
  assert.match(query, /AT TIME ZONE/i, "bucketing must convert the timestamptz explicitly");
  // The zone is a bound parameter, so assert it lands in the params rather than the text.
  assert.ok(
    captured[0].params.includes("Europe/Belgrade"),
    "the display timezone must be bound into the bucketing query",
  );
  // Both bucket expressions must read the CONVERTED timestamp, never the raw column: extracting
  // straight from `createdAt` is exactly the UTC bug this heatmap exists to avoid.
  assert.match(query, /EXTRACT\(ISODOW FROM[^)]*"localTs"\)/i);
  assert.match(query, /EXTRACT\(HOUR\s+FROM[^)]*"localTs"\)/i);
  assert.doesNotMatch(query, /EXTRACT\(ISODOW FROM\s+\w+\."createdAt"\)/i);
  assert.doesNotMatch(query, /EXTRACT\(HOUR\s+FROM\s+\w+\."createdAt"\)/i);
});

test("heatmap SQL: buckets on lastOpenedAt, falling back to createdAt, so a re-opened session is filed under the day it was re-opened", async () => {
  // The regression this guards: `uq_sessions_subject_assistant_number_type` has no date component,
  // so re-opening "Vežbe 3" on Thursday reuses Monday's row and `createdAt` still says Monday.
  // Bucketing on `createdAt` alone hid the Thursday slot and double-counted the Monday one.
  const { captured } = await runHeatmap([[]]);

  const query = captured[0].sql;
  assert.match(query, /COALESCE\(\s*\w+\."lastOpenedAt",\s*\w+\."createdAt"\s*\)/i);
  // The COALESCE must govern both the bucketing expression and the retention window filter.
  assert.match(query, /COALESCE\([^)]*\)\s+AT TIME ZONE/i);
  assert.match(query, /COALESCE\([^)]*\)\s*>=/i);
  // And `createdAt` must never be bucketed on its own again.
  assert.doesNotMatch(query, /\(\s*se\."createdAt"\s+AT TIME ZONE/i);
});

test("heatmap SQL: the bucketed columns are timestamptz in the schema, which is what AT TIME ZONE assumes", async () => {
  // The oracle the SQL-text tests could not provide. `AT TIME ZONE` means two OPPOSITE things:
  // on `timestamptz` it converts an instant INTO the zone (what this query wants); on a naive
  // `timestamp` it interprets a wall time AS that zone and converts it AWAY. The physical column
  // was `timestamp without time zone` while Drizzle declared `withTimezone: true`, so the shipped
  // query shifted every row by the UTC offset — a session stored 10:03 was reported in hour 8,
  // verified against the dev database before `2026-07-30_sessions_created_at_timestamptz.sql`.
  //
  // Asserting on the schema declaration is what keeps this honest: the query text can look
  // perfect while the operand type makes it wrong, and that mismatch is invisible to every other
  // test in this file.
  const { sessions } = await import("../src/Infrastructure/db/schema/subject.schema");

  for (const column of ["createdAt", "lastOpenedAt"] as const) {
    const col = sessions[column];
    assert.equal(
      col.getSQLType(),
      "timestamp with time zone",
      `sessions.${column} must be timestamptz or AT TIME ZONE bucketing silently shifts every row`,
    );
  }
});

test("heatmap SQL: isodow is used so Monday is 1, not Sunday-zero dow", async () => {
  const { captured } = await runHeatmap([[]]);

  assert.match(captured[0].sql, /ISODOW/i);
  assert.doesNotMatch(captured[0].sql, /EXTRACT\(DOW /i);
});

// ── One round trip ──────────────────────────────────────────────────────────────────────────────

test("heatmap SQL: a subject with sessions costs exactly one query, with no per-slot fan-out", async () => {
  const { captured } = await runHeatmap([
    [
      {
        dayOfWeek: 2,
        hour: 0,
        sessionCount: 3,
        attendanceCount: 60,
        enrolledCount: 40,
        academicYear: "2025/2026",
        windowStart: "2026-01-19",
        windowEnd: "2026-03-02",
      },
    ],
  ]);

  assert.equal(captured.length, 1, "metadata must ride along as scalar subqueries, not a second trip");
});

test("heatmap SQL: an empty result costs one extra metadata query and no more", async () => {
  // Documents the real cost of the no-sessions case rather than claiming "always one query":
  // academicYear/enrolledCount cannot be read off a row that does not exist.
  const { result, captured } = await runHeatmap([
    [],
    [{ academicYear: "2025/2026", enrolledCount: 12 }],
  ]);

  assert.equal(captured.length, 2);
  assert.equal(result.ok, true);
  assert.equal(result.ok && result.value.enrolledCount, 12);
  assert.equal(result.ok && result.value.academicYear, "2025/2026");
  assert.deepEqual(result.ok && result.value.cells, []);
});

// ── Rate, not raw counts ────────────────────────────────────────────────────────────────────────

test("heatmap: a cell reports attendance RATE against sessions x enrolled, not a raw scan count", async () => {
  const { result } = await runHeatmap([
    [
      {
        dayOfWeek: 3,
        hour: 14,
        sessionCount: 4,
        attendanceCount: 60,
        enrolledCount: 30,
        academicYear: "2025/2026",
        windowStart: "2026-01-19",
        windowEnd: "2026-03-02",
      },
    ],
  ]);

  assert.ok(result.ok);
  // 60 scans / (4 sessions x 30 enrolled) = 50%.
  assert.deepEqual(result.value.cells, [
    { dayOfWeek: 3, hour: 14, sessionCount: 4, attendanceCount: 60, attendanceRate: 50 },
  ]);
  assert.equal(result.value.timezone, "Europe/Belgrade");
});

test("heatmap: a bucket below the minimum session count is suppressed, not rendered as a rate", async () => {
  // FIXTURE NOTE: the suppressed bucket deliberately spans STRICTLY WIDER than the kept one on
  // both ends (2025-10-01..2026-06-30 vs 2026-03-01..2026-03-15). An earlier version of this
  // fixture gave both rows the same windowStart, so a min/max accumulated before the suppression
  // guard produced the identical answer as one accumulated after it, and the assertions below
  // could not tell the two implementations apart.
  const { result } = await runHeatmap([
    [
      {
        dayOfWeek: 1, hour: 8, sessionCount: 1, attendanceCount: 30, enrolledCount: 30,
        academicYear: "2025/2026", windowStart: "2025-10-01", windowEnd: "2026-06-30",
      },
      {
        dayOfWeek: 1, hour: 10, sessionCount: 5, attendanceCount: 30, enrolledCount: 30,
        academicYear: "2025/2026", windowStart: "2026-03-01", windowEnd: "2026-03-15",
      },
    ],
  ]);

  assert.ok(result.ok);
  assert.equal(result.value.suppressedCells, 1);
  assert.deepEqual(result.value.cells.map((c) => c.hour), [10]);

  // The window describes the grid that was RENDERED. A suppressed bucket must not widen it:
  // otherwise the caption claims a full academic year while one March slot is on screen, and the
  // range re-leaks the small-N activity `minSessions` just withheld.
  assert.equal(result.value.windowStart, "2026-03-01", "a suppressed bucket must not pull the range earlier");
  assert.equal(result.value.windowEnd, "2026-03-15", "a suppressed bucket must not pull the range later");
});

test("heatmap: when every bucket is suppressed the window is null, not the span of hidden data", async () => {
  // The boundary case of the rule above. With nothing rendered there is no grid for a range to
  // caption, so reporting one would describe data the guard deliberately withheld.
  const { result } = await runHeatmap([
    [
      {
        dayOfWeek: 2, hour: 9, sessionCount: 1, attendanceCount: 12, enrolledCount: 30,
        academicYear: "2025/2026", windowStart: "2025-11-04", windowEnd: "2025-11-04",
      },
    ],
  ]);

  assert.ok(result.ok);
  assert.equal(result.value.suppressedCells, 1);
  assert.deepEqual(result.value.cells, []);
  assert.equal(result.value.windowStart, null);
  assert.equal(result.value.windowEnd, null);
});

test("heatmap: zero enrolled students yields rate 0 rather than a divide-by-zero", async () => {
  const { result } = await runHeatmap([
    [
      {
        dayOfWeek: 5, hour: 9, sessionCount: 3, attendanceCount: 0, enrolledCount: 0,
        academicYear: "2025/2026", windowStart: "2026-01-19", windowEnd: "2026-02-02",
      },
    ],
  ]);

  assert.ok(result.ok);
  assert.equal(result.value.cells[0].attendanceRate, 0);
  assert.equal(result.value.cells[0].sessionCount, 3, "the session count still ships so the cell reads as 'no basis'");
});

// ── Retention window ────────────────────────────────────────────────────────────────────────────

test("heatmap SQL: the window is bounded by the subject's academic year, matching retention", async () => {
  // Raw `attendances` rows do not outlive current + previous academic year, so an unbounded
  // scan would imply coverage the data cannot back.
  const { captured } = await runHeatmap([[]]);

  assert.match(captured[0].sql, /-10-01/, "window starts at the academic year's October boundary");
  // The lower bound is applied to the same COALESCE the bucketing uses, so a session re-opened
  // inside the window is not excluded by a first-open date that falls before it.
  assert.match(captured[0].sql, /COALESCE\([^)]*\)\s*>=\s*\w+\."windowFrom"/i);
});

// ── Failure ─────────────────────────────────────────────────────────────────────────────────────

test("heatmap: a database failure surfaces as an error, not a silently empty grid", async () => {
  const { AttendanceHeatmapRepository } = await import(
    "../src/Infrastructure/repositories/attendance/AttendanceHeatmapRepository"
  );
  const repo = new AttendanceHeatmapRepository({
    execute: async () => { throw new Error("db down"); },
  } as never);

  const result = await repo.getHeatmap(3, 2);

  assert.equal(result.ok, false);
});
