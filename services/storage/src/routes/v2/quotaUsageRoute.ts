import { Hono } from "hono";
import { z } from "zod";
import { resolveEffectiveQuota } from "../../services/quotaService";
import { getUsage, getUsageBatch } from "../../services/usageService";

export const quotaRouter = new Hono();
export const usageRouter = new Hono();

const scopeQuerySchema = z.object({ scope: z.string().min(1) });

quotaRouter.get("/", async (c) => {
  const parsed = scopeQuerySchema.safeParse({ scope: c.req.query("scope") });
  if (!parsed.success) return c.json({ error: "Parametar 'scope' je obavezan" }, 400);

  const { limitBytes, definedAt, inheritedChain } = await resolveEffectiveQuota(parsed.data.scope);
  return c.json({
    scope: parsed.data.scope,
    effectiveLimitBytes: limitBytes,
    definedAt,
    inheritedChain: inheritedChain.map((q) => ({ scope: q.scope, limitBytes: q.limitBytes })),
  });
});

usageRouter.get("/", async (c) => {
  const parsed = scopeQuerySchema.safeParse({ scope: c.req.query("scope") });
  if (!parsed.success) return c.json({ error: "Parametar 'scope' je obavezan" }, 400);
  const includeChildren = c.req.query("includeChildren") === "true";
  const usage = await getUsage(parsed.data.scope, includeChildren);
  return c.json(usage);
});

usageRouter.get("/batch", async (c) => {
  const scopesParam = c.req.query("scopes");
  if (!scopesParam) return c.json({ error: "Parametar 'scopes' je obavezan" }, 400);
  const scopes = scopesParam.split(",").map((s) => s.trim()).filter(Boolean);
  if (scopes.length === 0) return c.json({ error: "Parametar 'scopes' je obavezan" }, 400);
  const usages = await getUsageBatch(scopes);
  return c.json({ items: usages });
});
