import { Hono } from "hono";
import { z } from "zod";
import {
  setQuotaSchema,
  setFileTypePolicySchema,
  setLifecyclePolicySchema,
  setRetentionPolicySchema,
  createMigrationSchema,
  setProviderLimitSchema,
  createProviderSchema,
  updateProviderSchema,
  setProviderScopeBindingSchema,
} from "../../schemas/adminSchemas";
import {
  listQuotas,
  setQuota,
  deleteQuota,
  listFileTypePolicies,
  setFileTypePolicy,
  deleteFileTypePolicy,
  getStatistics,
  searchAudit,
  listLifecyclePolicies,
  upsertLifecyclePolicy,
  listRetentionPolicies,
  upsertRetentionPolicy,
  listProviders,
  createProvider,
  updateProvider,
  deleteProvider,
  ProviderInUseError,
  listProviderScopeBindings,
  setProviderScopeBinding,
  deleteProviderScopeBinding,
  createMigration,
  getMigration,
  getProviderScopeBreakdown,
} from "../../services/adminService";
import { getProviderUsageSummary, setProviderLimit, listProviderLimits } from "../../services/providerUsageService";
import type { AdminPrincipal } from "../../middleware/adminAuth";

export const adminRouter = new Hono();

function actorOf(c: import("hono").Context): string {
  const principal = c.get("adminPrincipal") as AdminPrincipal | undefined;
  return principal?.sub ? `admin:${principal.sub}` : "admin:unknown";
}

// ── Quotas ───────────────────────────────────────────────────────────────────
adminRouter.get("/quotas", async (c) => {
  const rows = await listQuotas(c.req.query("scopePrefix"));
  return c.json(rows);
});

adminRouter.put("/quotas/:scope", async (c) => {
  const parsed = setQuotaSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Neispravan zahtev", details: parsed.error.flatten() }, 400);
  const row = await setQuota(c.req.param("scope"), parsed.data, actorOf(c));
  return c.json(row);
});

adminRouter.delete("/quotas/:scope", async (c) => {
  await deleteQuota(c.req.param("scope"), actorOf(c));
  return c.json({ success: true });
});

// ── File types ───────────────────────────────────────────────────────────────
adminRouter.get("/file-types", async (c) => {
  const rows = await listFileTypePolicies();
  return c.json(rows);
});

adminRouter.put("/file-types/:scope", async (c) => {
  const parsed = setFileTypePolicySchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Neispravan zahtev", details: parsed.error.flatten() }, 400);
  const row = await setFileTypePolicy(c.req.param("scope"), parsed.data, actorOf(c));
  return c.json(row);
});

adminRouter.delete("/file-types/:scope", async (c) => {
  await deleteFileTypePolicy(c.req.param("scope"), actorOf(c));
  return c.json({ success: true });
});

// ── Statistics ───────────────────────────────────────────────────────────────
adminRouter.get("/statistics", async (c) => {
  const stats = await getStatistics();
  return c.json(stats);
});

// ── Audit ────────────────────────────────────────────────────────────────────
adminRouter.get("/audit", async (c) => {
  const limitParam = c.req.query("limit");
  const result = await searchAudit({
    scope: c.req.query("scope"),
    actor: c.req.query("actor"),
    action: c.req.query("action"),
    from: c.req.query("from"),
    to: c.req.query("to"),
    cursor: c.req.query("cursor"),
    limit: limitParam ? Number(limitParam) : undefined,
  });
  return c.json(result);
});

// ── Lifecycle policies ───────────────────────────────────────────────────────
adminRouter.get("/lifecycle-policies", async (c) => {
  const rows = await listLifecyclePolicies();
  return c.json(rows);
});

adminRouter.put("/lifecycle-policies", async (c) => {
  const parsed = setLifecyclePolicySchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Neispravan zahtev", details: parsed.error.flatten() }, 400);
  const row = await upsertLifecyclePolicy(parsed.data, actorOf(c));
  return c.json(row, 201);
});

// ── Retention policies ───────────────────────────────────────────────────────
adminRouter.get("/retention-policies", async (c) => {
  const rows = await listRetentionPolicies();
  return c.json(rows);
});

adminRouter.put("/retention-policies", async (c) => {
  const parsed = setRetentionPolicySchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Neispravan zahtev", details: parsed.error.flatten() }, 400);
  const row = await upsertRetentionPolicy(parsed.data, actorOf(c));
  return c.json(row, 201);
});

// ── Providers / migrations ──────────────────────────────────────────────────
adminRouter.get("/providers", async (c) => {
  const rows = await listProviders();
  return c.json(rows);
});

adminRouter.post("/providers", async (c) => {
  const parsed = createProviderSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Neispravan zahtev", details: parsed.error.flatten() }, 400);
  const row = await createProvider(parsed.data, actorOf(c));
  return c.json(row, 201);
});

adminRouter.put("/providers/:id", async (c) => {
  const parsed = updateProviderSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Neispravan zahtev", details: parsed.error.flatten() }, 400);
  const row = await updateProvider(c.req.param("id"), parsed.data, actorOf(c));
  if (!row) return c.json({ error: "Provider nije pronađen" }, 404);
  return c.json(row);
});

adminRouter.delete("/providers/:id", async (c) => {
  try {
    await deleteProvider(c.req.param("id"), actorOf(c));
    return c.json({ success: true });
  } catch (err) {
    if (err instanceof ProviderInUseError) return c.json({ error: "Provider ima aktivne scope binding-e" }, 409);
    throw err;
  }
});

// ── Provider scope bindings (opt-in BYOS: institution -> own provider) ─────
adminRouter.get("/providers/scope-bindings", async (c) => {
  const rows = await listProviderScopeBindings();
  return c.json(rows);
});

adminRouter.put("/providers/scope-bindings/:scope", async (c) => {
  const parsed = setProviderScopeBindingSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Neispravan zahtev", details: parsed.error.flatten() }, 400);
  const row = await setProviderScopeBinding(c.req.param("scope"), parsed.data, actorOf(c));
  return c.json(row);
});

adminRouter.delete("/providers/scope-bindings/:scope", async (c) => {
  await deleteProviderScopeBinding(c.req.param("scope"), actorOf(c));
  return c.json({ success: true });
});

// ── Provider usage (global R2/free-tier-style caps) + per-scope breakdown ──
adminRouter.get("/providers/:id/usage", async (c) => {
  const summary = await getProviderUsageSummary(c.req.param("id"));
  const breakdown = await getProviderScopeBreakdown(summary.storage.usedBytes);
  return c.json({ ...summary, breakdown });
});

adminRouter.put("/providers/:id/limit", async (c) => {
  const parsed = setProviderLimitSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Neispravan zahtev", details: parsed.error.flatten() }, 400);
  const row = await setProviderLimit(c.req.param("id"), parsed.data, actorOf(c));
  return c.json(row);
});

adminRouter.get("/providers/limits", async (c) => {
  const rows = await listProviderLimits();
  return c.json(rows);
});

function migrationDto(job: {
  id: number;
  payload: unknown;
  state: string;
  runAfter: Date;
  lastError: string | null;
}) {
  const payload = job.payload as { fromProviderId: string; toProviderId: string; totalObjects?: number; migratedObjects?: number };
  return {
    id: String(job.id),
    fromProviderId: payload.fromProviderId,
    toProviderId: payload.toProviderId,
    state: job.state as "queued" | "running" | "done" | "failed",
    totalObjects: payload.totalObjects ?? null,
    migratedObjects: payload.migratedObjects ?? null,
    createdAt: job.runAfter.toISOString(),
    completedAt: job.state === "done" ? job.runAfter.toISOString() : null,
    lastError: job.lastError,
  };
}

adminRouter.post("/migrations", async (c) => {
  const parsed = createMigrationSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Neispravan zahtev", details: parsed.error.flatten() }, 400);
  const job = await createMigration(parsed.data, actorOf(c));
  return c.json(migrationDto(job), 201);
});

adminRouter.get("/migrations/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "Neispravan id" }, 400);
  const job = await getMigration(id);
  if (!job) return c.json({ error: "Migracija nije pronađena" }, 404);
  return c.json(migrationDto(job));
});
