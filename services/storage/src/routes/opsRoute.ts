import { Hono } from "hono";
import { sql } from "drizzle-orm";
import { db } from "../db/client";
import { jobs } from "../db/schema";
import { getDefaultProvider } from "../providers/ProviderRegistry";
import { metrics } from "../observability/metrics";

// Mounted at /api — GET /api/health (liveness), GET /api/ready (readiness).
export const healthRouter = new Hono();

// Standalone — GET /metrics (Prometheus exposition), mounted at root (not under /api).
export const metricsRouter = new Hono();

// Liveness — no dependency checks, must always be fast.
healthRouter.get("/health", (c) => c.json({ status: "ok", ts: new Date().toISOString() }));

// Readiness — DB connectivity + at least one provider reachable.
healthRouter.get("/ready", async (c) => {
  const checks: Record<string, boolean> = { db: false, provider: false };

  try {
    await db.execute(sql`SELECT 1`);
    checks.db = true;
  } catch (err) {
    console.error("[Storage] readiness DB check failed:", err);
  }

  try {
    const provider = await getDefaultProvider();
    // Cheap reachability probe: head a well-known non-existent key — any response
    // (including a clean "not found") proves the endpoint/credentials are reachable.
    await provider.head("__readiness-probe__");
    checks.provider = true;
  } catch (err) {
    console.error("[Storage] readiness provider check failed:", err);
  }

  const ready = checks.db && checks.provider;
  return c.json({ status: ready ? "ready" : "not_ready", checks }, ready ? 200 : 503);
});

metricsRouter.get("/metrics", async (c) => {
  let jobLag = 0;
  try {
    const [row] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(jobs)
      .where(sql`state = 'queued' AND run_after < now()`);
    jobLag = Number(row?.count ?? 0);
  } catch (err) {
    console.error("[Storage] metrics job-lag query failed:", err);
  }

  return c.text(metrics.renderExposition(jobLag), 200, { "Content-Type": "text/plain; version=0.0.4" });
});
