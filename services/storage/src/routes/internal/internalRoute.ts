import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { scanResultSchema } from "../../schemas/adminSchemas";
import { verifyHmacSignature } from "../../middleware/internalAuth";
import { db } from "../../db/client";
import { files } from "../../db/schema";
import { writeAudit } from "../../services/auditService";
import { tickJobs } from "../../services/jobsService";
import { metrics } from "../../observability/metrics";

export const internalRouter = new Hono();

internalRouter.post("/scan-result", async (c) => {
  const rawBody = await c.req.text();
  const signature = c.req.header("x-signature");
  if (!verifyHmacSignature(rawBody, signature)) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return c.json({ error: "Neispravan JSON" }, 400);
  }

  const parsed = scanResultSchema.safeParse(json);
  if (!parsed.success) {
    return c.json({ error: "Neispravan zahtev", details: parsed.error.flatten() }, 400);
  }

  const fileRows = await db.select().from(files).where(eq(files.id, parsed.data.fileId)).limit(1);
  const file = fileRows[0];
  if (!file) return c.json({ error: "Fajl nije pronađen" }, 404);

  await db.update(files).set({ scanStatus: parsed.data.status }).where(eq(files.id, parsed.data.fileId));
  await writeAudit({
    actor: "system:av_scan",
    action: "file.scan_result",
    scope: file.scope,
    fileId: file.id,
    detail: { status: parsed.data.status, ...(parsed.data.detail ?? {}) },
  });

  return c.json({ success: true });
});

internalRouter.post("/jobs/tick", async (c) => {
  const start = Date.now();
  const result = await tickJobs();
  metrics.observeJobTick(Date.now() - start);
  return c.json(result);
});
