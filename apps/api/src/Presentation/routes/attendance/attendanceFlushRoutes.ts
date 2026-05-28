import * as crypto from "crypto";
import { Hono } from "hono";
import { flushAll } from "../../../Infrastructure/cache/attendanceBuffer";

function isAuthorizedCron(authHeader: string): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return false;
  const expected = `Bearer ${cronSecret}`;
  return (
    authHeader.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(authHeader), Buffer.from(expected))
  );
}

export function createAttendanceFlushRouter(): Hono {
  const r = new Hono();

  // Vercel cron: flush pending attendance from Valkey buffer into DB.
  // Schedule: every 2 minutes — vercel.json cron entry targets /api/attendance/flush.
  // Protected by CRON_SECRET (same pattern as /api/status/run-uptime-check).
  r.get("/flush", async (c) => {
    const authHeader = c.req.header("authorization") ?? "";
    if (!isAuthorizedCron(authHeader)) return c.json({ error: "Unauthorized" }, 401);

    try {
      await flushAll();
      return c.json({ ok: true });
    } catch (err) {
      return c.json({ ok: false, error: String(err) }, 500);
    }
  });

  return r;
}
