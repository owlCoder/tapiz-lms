import { Hono } from "hono";
import { sql } from "drizzle-orm";
import { db } from "../db/client";
import { jobs } from "../db/schema";
import { getDefaultProvider } from "../providers/ProviderRegistry";
import { cache } from "../cache/cache";
import { metrics } from "../observability/metrics";

// Mounted at /api — GET /api/health (liveness), GET /api/ready (readiness).
export const healthRouter = new Hono();

// Standalone — GET /metrics (Prometheus exposition), mounted at root (not under /api).
export const metricsRouter = new Hono();

// Liveness — no dependency checks, must always be fast.
healthRouter.get("/health", (c) => c.json({ status: "ok", ts: new Date().toISOString() }));

// The provider probe is a real R2 HeadObject (Class B, billed) — cache the
// outcome so readiness polling costs at most one op per TTL window, not one
// per poll. In-process cache first (survives even without Redis), Redis second
// (shared across warm serverless instances). Failures are NOT cached: a
// not-ready result should retry on the next poll.
const PROVIDER_PROBE_TTL_SEC = 300;
let lastProbe: { ok: true; at: number } | null = null;

async function probeProviderCached(): Promise<boolean> {
  if (lastProbe && Date.now() - lastProbe.at < PROVIDER_PROBE_TTL_SEC * 1000) return true;

  const provider = await getDefaultProvider();
  const cacheKey = `ready:provider:${provider.id}`;
  if ((await cache.get(cacheKey)) === "ok") {
    lastProbe = { ok: true, at: Date.now() };
    return true;
  }

  // Cheap reachability probe: head a well-known non-existent key — any response
  // (including a clean "not found") proves the endpoint/credentials are reachable.
  await provider.head("__readiness-probe__");
  lastProbe = { ok: true, at: Date.now() };
  await cache.set(cacheKey, "ok", PROVIDER_PROBE_TTL_SEC);
  return true;
}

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
    checks.provider = await probeProviderCached();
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
