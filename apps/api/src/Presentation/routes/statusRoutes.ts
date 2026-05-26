import { Hono } from "hono";
import { sql } from "drizzle-orm";
import * as crypto from "crypto";
import { db, pool } from "../../Infrastructure/db/index";
import { incidents, incident_updates, uptime_checks, type IncidentTranslations } from "../../Infrastructure/db/schema/status.schema";
import { desc, eq, gt, lt } from "drizzle-orm";
import { authenticate, authorize } from "../middleware/auth";
import { parseBody, parseParams, parseQuery } from "../middleware/validate";
import {
  createIncidentBodySchema,
  createIncidentUpdateBodySchema,
  incidentIdParamSchema,
  statusLangQuerySchema,
  updateIdParamSchema,
  updateIncidentBodySchema,
  updateIncidentUpdateBodySchema,
  uptimeQuerySchema,
} from "../schemas/statusSchemas";

type SupportedLang = "sr" | "en" | "fr" | "hu" | "sr-Cyrl";
const FALLBACK_LANG: SupportedLang = "sr";

async function probeHttp(url: string, degradedMs = 3000): Promise<{ ok: boolean; latency: number | null; status: "operational" | "degraded" | "outage" }> {
  const start = Date.now();
  try {
    const res = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(5000) });
    const latency = Date.now() - start;
    const ok = res.ok || res.status < 500;
    return { ok, latency, status: !ok ? "outage" : latency > degradedMs ? "degraded" : "operational" };
  } catch {
    return { ok: false, latency: null, status: "outage" };
  }
}

async function probeDb(): Promise<{ ok: boolean; latency: number | null; status: "operational" | "degraded" | "outage" }> {
  const start = Date.now();
  try {
    await db.execute(sql`SELECT 1`);
    const latency = Date.now() - start;
    return { ok: true, latency, status: latency > 2000 ? "degraded" : "operational" };
  } catch {
    return { ok: false, latency: null, status: "outage" };
  }
}

function pickTranslation(original: string, translations: IncidentTranslations | null | undefined, lang: SupportedLang): string {
  if (lang === FALLBACK_LANG || !translations) return original;
  return (translations as Record<string, string>)[lang] ?? original;
}

async function fetchIncidents() {
  const incidentRows = await db
    .select()
    .from(incidents)
    .orderBy(desc(incidents.created_at))
    .limit(20);

  const incidentIds = incidentRows.map(i => i.id);
  const updateRows = incidentIds.length > 0
    ? await db
        .select()
        .from(incident_updates)
        .where(sql`incident_id = ANY(ARRAY[${sql.raw(incidentIds.join(","))}]::int[])`)
        .orderBy(desc(incident_updates.created_at))
    : [];

  return { incidentRows, updateRows };
}

export function createStatusRouter(): Hono {
  const router = new Hono();

  // ── Public status endpoint ──────────────────────────────────────────────────

  router.get("/", async (c) => {
    const { lang: langQuery } = parseQuery(c, statusLangQuerySchema);
    const lang = (langQuery ?? FALLBACK_LANG) as SupportedLang;

    const STORAGE_URL = process.env.STORAGE_SERVICE_URL ?? "";
    const MAIL_URL    = process.env.MAIL_SERVICE_URL    ?? "";
    const PDF_URL     = process.env.PDF_SERVICE_URL     ?? "";
    const EXCEL_URL   = process.env.EXCEL_SERVICE_URL   ?? "";

    const [dbProbe, storageProbe, mailProbe, pdfProbe, excelProbe] = await Promise.all([
      probeDb(),
      STORAGE_URL ? probeHttp(STORAGE_URL + "/health", 3000) : null,
      MAIL_URL    ? probeHttp(MAIL_URL    + "/health", 3000) : null,
      PDF_URL     ? probeHttp(PDF_URL     + "/health", 3000) : null,
      EXCEL_URL   ? probeHttp(EXCEL_URL   + "/health", 3000) : null,
    ]);

    const ext = (probe: typeof storageProbe) =>
      probe ? { status: probe.status, latency: probe.latency } : { status: "operational" as const, latency: null };

    const services = [
      { name: "Tapiz Web UI",          status: "operational", latency: 15 },
      { name: "Tapiz REST API",        status: "operational", latency: 24 },
      { name: "PostgreSQL",            status: dbProbe.status, latency: dbProbe.latency },
      { name: "Valkey Service",        status: "operational", latency: 3 },
      { name: "Tapiz Auth Service",    status: "operational", latency: 12 },
      { name: "Tapiz Storage Service", ...ext(storageProbe) },
      { name: "Tapiz Email Service",   ...ext(mailProbe) },
      { name: "Tapiz PDF Service",     ...ext(pdfProbe) },
      { name: "Tapiz Excel Service",   ...ext(excelProbe) },
    ];

    const { incidentRows, updateRows } = await fetchIncidents();

    const incidentsOut = incidentRows.map(inc => ({
      id:         `INC-${inc.created_at.getFullYear()}-${String(inc.id).padStart(3, "0")}`,
      date:       inc.created_at.toISOString().split("T")[0],
      resolvedAt: inc.resolved_at?.toISOString().split("T")[0] ?? null,
      title:      pickTranslation(inc.title, inc.translations, lang),
      severity:   inc.severity,
      status:     inc.status,
      updates:    updateRows
        .filter(u => u.incident_id === inc.id)
        .map(u => ({
          time:    u.created_at.toLocaleTimeString("sr-Latn-RS", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Belgrade" }),
          message: pickTranslation(u.message, u.translations, lang),
        })),
    }));

    // Fire-and-forget uptime record (max one per hour per service)
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    db.select({ checked_at: uptime_checks.checked_at })
      .from(uptime_checks)
      .where(gt(uptime_checks.checked_at, oneHourAgo))
      .limit(1)
      .then(recent => {
        if (recent.length > 0) return;
        const rows = [
          { service_name: "Tapiz REST API",  status: "up" as const, response_time_ms: dbProbe.latency ?? null },
          { service_name: "PostgreSQL",       status: dbProbe.ok ? "up" as const : "down" as const, response_time_ms: dbProbe.latency ?? null },
          ...(STORAGE_URL ? [{ service_name: "Tapiz Storage Service", status: storageProbe!.ok ? "up" as const : "down" as const, response_time_ms: storageProbe!.latency ?? null }] : []),
          ...(MAIL_URL    ? [{ service_name: "Tapiz Email Service",   status: mailProbe!.ok   ? "up" as const : "down" as const, response_time_ms: mailProbe!.latency   ?? null }] : []),
          ...(PDF_URL     ? [{ service_name: "Tapiz PDF Service",     status: pdfProbe!.ok    ? "up" as const : "down" as const, response_time_ms: pdfProbe!.latency    ?? null }] : []),
          ...(EXCEL_URL   ? [{ service_name: "Tapiz Excel Service",   status: excelProbe!.ok  ? "up" as const : "down" as const, response_time_ms: excelProbe!.latency  ?? null }] : []),
        ];
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        db.delete(uptime_checks).where(lt(uptime_checks.checked_at, thirtyDaysAgo))
          .then(() => db.insert(uptime_checks).values(rows.map(r => ({ ...r, checked_at: now }))))
          .catch(() => {});
      })
      .catch(() => {});

    return c.json({
      updated_at:          new Date().toISOString(),
      has_active_incident: incidentsOut.some(i => i.status !== "resolved"),
      services,
      pool: {
        total:  pool.totalCount ?? 0,
        active: pool.totalCount !== undefined && pool.idleCount !== undefined ? pool.totalCount - pool.idleCount : 0,
      },
      incidents: incidentsOut,
    });
  });

  // ── Vercel cron: run uptime check every hour ─────────────────────────────
  router.get("/run-uptime-check", async (c) => {
    const authHeader = c.req.header("authorization") ?? "";
    const cronSecret = process.env.CRON_SECRET ?? "";
    const expected = `Bearer ${cronSecret}`;
    const isAuthorized = authHeader.length === expected.length &&
      crypto.timingSafeEqual(Buffer.from(authHeader), Buffer.from(expected));
    if (!isAuthorized) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const STORAGE_URL = process.env.STORAGE_SERVICE_URL ?? "";
    const MAIL_URL    = process.env.MAIL_SERVICE_URL    ?? "";
    const PDF_URL     = process.env.PDF_SERVICE_URL     ?? "";
    const EXCEL_URL   = process.env.EXCEL_SERVICE_URL   ?? "";

    const [dbProbe, storageProbe, mailProbe, pdfProbe, excelProbe] = await Promise.all([
      probeDb(),
      STORAGE_URL ? probeHttp(STORAGE_URL + "/health") : null,
      MAIL_URL    ? probeHttp(MAIL_URL    + "/health") : null,
      PDF_URL     ? probeHttp(PDF_URL     + "/health") : null,
      EXCEL_URL   ? probeHttp(EXCEL_URL   + "/health") : null,
    ]);

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    await db.delete(uptime_checks).where(lt(uptime_checks.checked_at, thirtyDaysAgo));

    const rows = [
      { service_name: "Tapiz REST API",        status: "up" as const, response_time_ms: dbProbe.latency ?? null },
      { service_name: "PostgreSQL",            status: dbProbe.ok ? "up" as const : "down" as const, response_time_ms: dbProbe.latency ?? null },
      ...(STORAGE_URL ? [{ service_name: "Tapiz Storage Service", status: storageProbe!.ok ? "up" as const : "down" as const, response_time_ms: storageProbe!.latency ?? null }] : []),
      ...(MAIL_URL    ? [{ service_name: "Tapiz Email Service",   status: mailProbe!.ok   ? "up" as const : "down" as const, response_time_ms: mailProbe!.latency   ?? null }] : []),
      ...(PDF_URL     ? [{ service_name: "Tapiz PDF Service",     status: pdfProbe!.ok    ? "up" as const : "down" as const, response_time_ms: pdfProbe!.latency    ?? null }] : []),
      ...(EXCEL_URL   ? [{ service_name: "Tapiz Excel Service",   status: excelProbe!.ok  ? "up" as const : "down" as const, response_time_ms: excelProbe!.latency  ?? null }] : []),
    ];

    await db.insert(uptime_checks).values(rows.map(r => ({ ...r, checked_at: now })));
    return c.json({ ok: true, checked: rows.length });
  });

  // ── Public uptime stats ───────────────────────────────────────────────────
  router.get("/uptime", async (c) => {
    const { days } = parseQuery(c, uptimeQuerySchema);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const rows = await db
      .select()
      .from(uptime_checks)
      .where(sql`${uptime_checks.checked_at} >= ${since}`);

    const byService = new Map<string, Map<string, { total: number; up: number; sumMs: number }>>();
    for (const row of rows) {
      let dayMap = byService.get(row.service_name);
      if (!dayMap) { dayMap = new Map(); byService.set(row.service_name, dayMap); }
      const dateKey = row.checked_at.toISOString().split("T")[0];
      let d = dayMap.get(dateKey);
      if (!d) { d = { total: 0, up: 0, sumMs: 0 }; dayMap.set(dateKey, d); }
      d.total++;
      if (row.status === "up") d.up++;
      if (row.response_time_ms) d.sumMs += row.response_time_ms;
    }

    const services = Array.from(byService.entries()).map(([name, dayMap]) => ({
      name,
      days: Array.from(dayMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, d]) => ({
          date,
          uptimePercentage: d.total > 0 ? Math.round((d.up / d.total) * 1000) / 10 : null,
          avgResponseMs:    d.up > 0 ? Math.round(d.sumMs / d.up) : null,
        })),
    }));

    return c.json({ services });
  });

  // ── Admin CRUD (super_admin only) ───────────────────────────────────────────

  router.use("/admin/*", authenticate, authorize("super_admin"));

  // GET /api/status/admin/incidents — full data with translations for admin UI
  router.get("/admin/incidents", async (c) => {
    const { incidentRows, updateRows } = await fetchIncidents();
    return c.json(
      incidentRows.map(inc => ({
        id:           inc.id,
        displayId:    `INC-${inc.created_at.getFullYear()}-${String(inc.id).padStart(3, "0")}`,
        title:        inc.title,
        translations: inc.translations ?? {},
        severity:     inc.severity,
        status:       inc.status,
        createdAt:    inc.created_at.toISOString(),
        resolvedAt:   inc.resolved_at?.toISOString() ?? null,
        updates: updateRows
          .filter(u => u.incident_id === inc.id)
          .map(u => ({
            id:           u.id,
            message:      u.message,
            translations: u.translations ?? {},
            createdAt:    u.created_at.toISOString(),
          })),
      }))
    );
  });

  // POST /api/status/admin/incidents
  router.post("/admin/incidents", async (c) => {
    const body = await parseBody(c, createIncidentBodySchema);

    const [inc] = await db.insert(incidents).values({
      title:    body.title.trim(),
      severity: (body.severity ?? "minor") as "minor" | "major" | "critical",
      status:   (body.status ?? "investigating") as "investigating" | "identified" | "monitoring" | "resolved",
    }).returning();

    if (body.updates?.length) {
      await db.insert(incident_updates).values(
        body.updates.map(u => ({ incident_id: inc.id, message: u.message }))
      );
    }

    return c.json({ id: inc.id }, 201);
  });

  // PATCH /api/status/admin/incidents/:id — update incident fields + translations
  router.patch("/admin/incidents/:id", async (c) => {
    const { id } = parseParams(c, incidentIdParamSchema);
    const body = await parseBody(c, updateIncidentBodySchema);

    await db.update(incidents).set({
      ...(body.title        !== undefined && { title:       body.title }),
      ...(body.severity     !== undefined && { severity:    body.severity as "minor" | "major" | "critical" }),
      ...(body.status       !== undefined && { status:      body.status as "investigating" | "identified" | "monitoring" | "resolved" }),
      ...(body.resolvedAt   !== undefined && { resolved_at: body.resolvedAt ? new Date(body.resolvedAt) : null }),
      ...(body.translations !== undefined && { translations: body.translations }),
    }).where(eq(incidents.id, id));

    return c.json({ ok: true });
  });

  // DELETE /api/status/admin/incidents/:id
  router.delete("/admin/incidents/:id", async (c) => {
    const { id } = parseParams(c, incidentIdParamSchema);
    await db.delete(incidents).where(eq(incidents.id, id));
    return c.json({ ok: true });
  });

  // POST /api/status/admin/incidents/:id/updates
  router.post("/admin/incidents/:id/updates", async (c) => {
    const { id: incidentId } = parseParams(c, incidentIdParamSchema);
    const body = await parseBody(c, createIncidentUpdateBodySchema);

    const [upd] = await db.insert(incident_updates).values({
      incident_id: incidentId,
      message:     body.message.trim(),
    }).returning();

    return c.json({ id: upd.id }, 201);
  });

  // PATCH /api/status/admin/updates/:id — update message or translations
  router.patch("/admin/updates/:id", async (c) => {
    const { id } = parseParams(c, updateIdParamSchema);
    const body = await parseBody(c, updateIncidentUpdateBodySchema);

    await db.update(incident_updates).set({
      ...(body.message      !== undefined && { message:      body.message }),
      ...(body.translations !== undefined && { translations: body.translations }),
    }).where(eq(incident_updates.id, id));

    return c.json({ ok: true });
  });

  // DELETE /api/status/admin/updates/:id
  router.delete("/admin/updates/:id", async (c) => {
    const { id } = parseParams(c, updateIdParamSchema);
    await db.delete(incident_updates).where(eq(incident_updates.id, id));
    return c.json({ ok: true });
  });

  return router;
}
