import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import Redis from "ioredis";
import type { Session } from "../src/Domain/models/Session";
import type { ILogger } from "../src/Domain/ports/ILogger";

const url = process.env.TAPIZ_TEST_VALKEY_URL;

test("rotating QR: in-flight scans overlap briefly, images follow their token, expiry and revocation stay strict", {
  skip: !url,
}, async () => {
  assert(["localhost", "127.0.0.1", "[::1]"].includes(new URL(url!).hostname), "disposable local Valkey only");
  process.env.JWT_SECRET = "qr-rotation-test-only";
  process.env.CACHE_PREFIX = `qr_rotation_${randomUUID()}`;
  const { setValkeyClient } = await import("../src/Infrastructure/cache/valkeyClient");
  const { setSessionScanCache, getSessionScanCache, deleteSessionScanCache, sessionScanKey, enrollmentSetKey,
    warmEnrollmentCache, QR_ROTATION_GRACE_SECONDS } = await import("../src/Infrastructure/cache/scanCache");
  const { atomicScan, atomicAssistantScan } = await import("../src/Infrastructure/cache/attendanceScan");
  const { AttendanceScanService } = await import("../src/Application/services/attendance/AttendanceScanService");
  const { cacheKey } = await import("../src/shared/cacheKey");
  const { Ok } = await import("../src/shared/result");
  const { drainBackgroundTasks } = await import("../src/Infrastructure/background/backgroundTask");
  const { SessionQrService } = await import("../src/Application/services/session/SessionQrService");
  const client = new Redis(url!);
  setValkeyClient(client);
  const session = { id: 1, sessionNumber: 1, sessionType: "Predavanja", isActive: true,
    qrToken: "first", qrExpiresAt: new Date(Date.now() + 60_000), assistant: { id: 1 }, subject: { id: 1 } } as Session;
  const logger: ILogger = { info() {}, warn() {}, error() {}, debug() {} };
  const qr = new SessionQrService({} as never, logger);
  const scan = (studentId: number, token: string, nowSeconds = Math.floor(Date.now() / 1000),
    term = { sessionId: 1, sessionNumber: 1 }) => atomicScan({
    entry: { sessionId: term.sessionId, studentId, tokenAtScan: token, recordedAt: new Date().toISOString() }, token,
    sessionScanKey: sessionScanKey(term.sessionId), enrollmentKey: enrollmentSetKey(1), enrollmentKeyPopulated: true,
    nowSeconds, subjectId: 1, sessionType: "Predavanja", sessionNumber: term.sessionNumber,
  });
  try {
    await warmEnrollmentCache(1, [1, 2, 3, 4, 5, 6]);
    const first = await qr.buildAndCacheQR(session, "first", session.qrExpiresAt, 1);
    const oldSnapshot = { ...session };
    session.qrToken = "second";
    const second = await qr.buildAndCacheQR(session, "second", session.qrExpiresAt, 1, "first");
    // A delayed active-session poll for the old token cannot overwrite the new image.
    assert.equal(await qr.getQrDataUrl(oldSnapshot, 60), first.qrDataUrl);
    assert.equal(await qr.getQrDataUrl(session, 60), second.qrDataUrl);
    assert.notEqual(first.qrDataUrl, second.qrDataUrl);
    assert.equal(await scan(1, "first"), "ok");
    assert.equal(await scan(1, "second"), "duplicate");
    assert.equal(await scan(2, "second"), "ok");
    // Parallel assistant, same term: neither QR flow can award duplicate attendance.
    await setSessionScanCache(2, { token: "other-assistant", expiresAt: session.qrExpiresAt.toISOString(),
      subjectId: 1, sessionNumber: 1, sessionType: "Predavanja", assistantId: 2 });
    assert.equal(await scan(1, "other-assistant", undefined, { sessionId: 2, sessionNumber: 1 }), "duplicate");
    assert.equal(await atomicAssistantScan({
      entry: { sessionId: 2, studentId: 2, tokenAtScan: "assistant:2", recordedAt: new Date().toISOString() },
      enrollmentKey: enrollmentSetKey(1), enforceEnrollment: true,
      subjectId: 1, sessionType: "Predavanja", sessionNumber: 1,
    }), "duplicate");
    // A different assistant may record the next numbered term.
    await setSessionScanCache(3, { token: "next-term", expiresAt: session.qrExpiresAt.toISOString(),
      subjectId: 1, sessionNumber: 2, sessionType: "Predavanja", assistantId: 2 });
    assert.equal(await scan(1, "next-term", undefined, { sessionId: 3, sessionNumber: 2 }), "ok");
    // Assistant-initiated first scan also blocks a duplicate student self-scan.
    assert.equal(await atomicAssistantScan({
      entry: { sessionId: 4, studentId: 4, tokenAtScan: "assistant:2", recordedAt: new Date().toISOString() },
      enrollmentKey: enrollmentSetKey(1), enforceEnrollment: true,
      subjectId: 1, sessionType: "Predavanja", sessionNumber: 3,
    }), "ok");
    await setSessionScanCache(5, { token: "third-term", expiresAt: session.qrExpiresAt.toISOString(),
      subjectId: 1, sessionNumber: 3, sessionType: "Predavanja", assistantId: 1 });
    assert.equal(await scan(4, "third-term", undefined, { sessionId: 5, sessionNumber: 3 }), "duplicate");
    assert.equal(await scan(3, "unknown"), "bad_token");
    assert.equal(await scan(999, "second"), "not_enrolled");
    const cache = await getSessionScanCache(1);
    assert(cache);
    assert.equal(cache.expiresAt, session.qrExpiresAt.toISOString());
    const afterOverlap = Math.floor(Date.now() / 1000) + QR_ROTATION_GRACE_SECONDS + 1;
    assert.equal(await scan(3, "first", afterOverlap), "bad_token");
    assert.equal(await scan(3, "second", afterOverlap), "ok");
    // Another rotation cannot revive an already-expired prior token.
    await client.setex(sessionScanKey(1), 60, JSON.stringify({ ...cache, previousTokens: { first: Math.floor(Date.now() / 1000) - 1 } }));
    session.qrToken = "third";
    await qr.buildAndCacheQR(session, "third", session.qrExpiresAt, 1, "second");
    assert.equal(await scan(4, "first"), "bad_token");
    assert.equal(await scan(4, "second"), "ok");
    assert.equal(await scan(5, "third", cache.expiresAtUnix + 1), "expired");
    // A stale cache entry must not reject the current DB token. Claiming the flush key
    // keeps this token-path test independent of MySQL; pending scans are removed below.
    let dbReads = 0;
    const service = new AttendanceScanService({} as never,
      { isStudentEnrolled: async () => Ok(true) },
      { findById: async () => { dbReads++; return Ok(session); } } as never,
      {} as never, logger, {} as never, {} as never);
    await setSessionScanCache(1, { token: "stale", expiresAt: session.qrExpiresAt.toISOString(),
      subjectId: 1, sessionNumber: 1, sessionType: "Predavanja", assistantId: 1 });
    await client.set(cacheKey("attendance", "flush", "due", 1), "fixture", "EX", 60);
    assert.equal((await service.scan(6, { sessionId: 1, token: "third" })).ok, true);
    await drainBackgroundTasks();
    assert.equal(dbReads, 1);
    assert.equal((await getSessionScanCache(1))?.token, "third");
    await deleteSessionScanCache(1);
    assert.equal(await scan(6, "second"), "no_session");
    assert.equal(await scan(6, "third"), "no_session");
    session.isActive = false;
    session.qrExpiresAt = new Date(0);
    const revoked = await service.scan(5, { sessionId: 1, token: "third" });
    assert(!revoked.ok);
    assert.equal(revoked.error.code, "QR_CODE_EXPIRED");
  } finally {
    const keys = await client.keys(`${process.env.CACHE_PREFIX}:*`);
    if (keys.length) await client.del(...keys);
    await client.quit();
  }
});
