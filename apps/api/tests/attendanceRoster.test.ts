import assert from "node:assert/strict";
import { test } from "node:test";
import type { Redis } from "ioredis";
import { setValkeyClient } from "../src/Infrastructure/cache/valkeyClient";
import { Ok } from "../src/shared/result";

process.env.JWT_SECRET = "test-secret";

const timestamp = "2026-10-18T12:00:00.000Z";

test("live roster: reads pending in bounded batches, ignores malformed and foreign-session entries", async () => {
  const { readPendingRoster } = await import("../src/Infrastructure/cache/attendanceRoster");
  const batches: number[] = [];
  setValkeyClient({ status: "ready", smembers: async () => Array.from({ length: 1001 }, (_, i) => String(i)),
    mget: async (...keys: string[]) => { batches.push(keys.length); return keys.map(key => {
      if (key === "0") return "invalid json";
      if (key === "1") return JSON.stringify({ sessionId: 2, studentId: 10, recordedAt: timestamp });
      if (key === "2") return JSON.stringify({ sessionId: 1, studentId: 11, recordedAt: "invalid date" });
      if (key === "3") return null;
      return JSON.stringify({ sessionId: 1, studentId: Number(key), recordedAt: timestamp });
    }); },
  } as unknown as Redis);
  try {
    const rows = await readPendingRoster(1);
    assert.equal(rows.length, 997);
    assert.deepEqual(batches, [500, 500, 1]);
    assert.equal(rows[0].studentId, 4);
  } finally { setValkeyClient(null); }
});

test("live roster: subject authorization precedes any pending cache or roster read", async () => {
  let cacheReads = 0, rosterReads = 0;
  setValkeyClient({ status: "ready", smembers: async () => { cacheReads++; return []; } } as unknown as Redis);
  let allowed = false;
  const { AttendanceBaseService } = await import("../src/Application/services/attendance/AttendanceCoreService");
  const service = new AttendanceBaseService(
    { findSessionRoster: async () => { rosterReads++; return Ok([]); } } as never,
    {} as never, { findById: async () => Ok({ subject: { id: 4 } }) } as never,
    {} as never, { info() {}, warn() {}, error() {} },
    { hasAccess: async () => Ok(allowed) } as never, {} as never,
  );
  try {
    assert.equal((await service.getSessionRoster(1, 7)).ok, false);
    assert.deepEqual([cacheReads, rosterReads], [0, 0]);
    allowed = true;
    assert.deepEqual(await service.getSessionRoster(1, 7), Ok([]));
    assert.deepEqual([cacheReads, rosterReads], [1, 1]);
  } finally { setValkeyClient(null); }
});

test("live roster: a cache outage is reported instead of silently showing an incomplete list", async () => {
  setValkeyClient({ status: "ready", smembers: async () => { throw new Error("offline"); } } as unknown as Redis);
  const { AttendanceBaseService } = await import("../src/Application/services/attendance/AttendanceCoreService");
  const service = new AttendanceBaseService({} as never, {} as never,
    { findById: async () => Ok({ subject: { id: 4 } }) } as never, {} as never,
    { info() {}, warn() {}, error() {} }, { hasAccess: async () => Ok(true) } as never, {} as never);
  try { assert.equal((await service.getSessionRoster(1, 7)).ok, false); }
  finally { setValkeyClient(null); }
});

test("session attendance: a co-assistant reads the complete session after subject authorization", async () => {
  const { AttendanceBaseService } = await import("../src/Application/services/attendance/AttendanceCoreService");
  let allowed = false;
  const calls: number[][] = [];
  const rows = Array.from({ length: 131 }, (_, id) => ({ id: id + 1 }));
  const service = new AttendanceBaseService({ findBySession: async (...args: number[]) => {
    calls.push(args); return Ok(rows);
  } } as never, {} as never,
  { findById: async () => Ok({ subject: { id: 4, assistant: { id: 99 } } }) } as never,
  {} as never, { info() {}, warn() {}, error() {} },
  { hasAccess: async (assistantId: number, subjectId: number) => {
    assert.deepEqual([assistantId, subjectId], [7, 4]); return Ok(allowed);
  } } as never, {} as never);
  assert.equal((await service.getBySession(1, 7)).ok, false);
  assert.equal(calls.length, 0, "unauthorized callers cannot query the roster");
  allowed = true;
  assert.deepEqual(await service.getBySession(1, 7), Ok(rows));
  assert.deepEqual(calls, [[1]], "the subject owner must not filter out co-assistants' reads");
});

test("session attendance: a missing session never reaches the attendance repository", async () => {
  const { AttendanceBaseService } = await import("../src/Application/services/attendance/AttendanceCoreService");
  const service = new AttendanceBaseService({} as never, {} as never,
    { findById: async () => Ok(null) } as never, {} as never,
    { info() {}, warn() {}, error() {} }, {} as never, {} as never);
  assert.equal((await service.getBySession(404, 7)).ok, false);
});
