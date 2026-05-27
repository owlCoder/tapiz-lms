import { Hono } from "hono";
import * as crypto from "crypto";
import { db, pool } from "../../Infrastructure/db/index";
import { incidents, incident_updates, uptime_checks } from "../../Infrastructure/db/schema/status.schema";
import { desc, eq, gt, lt, sql } from "drizzle-orm";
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
  type SupportedLang,
} from "../schemas/statusSchemas";
import {
  probeHttp,
  probeDb,
  pickTranslation,
  fetchIncidents,
  recordUptimeCheck,
} from "../../Application/services/status/StatusService";

const FALLBACK_LANG: SupportedLang = "sr";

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
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    db.select({ checked_at: uptime_checks.checked_at })
      .from(uptime_checks)
      .where(gt(uptime_checks.checked_at, oneHourAgo))
      .limit(1)
      .then(recent => {
        if (recent.length > 0) return;
        recordUptimeCheck(
          { dbProbe, storageProbe, mailProbe, pdfProbe, excelProbe },
          { STORAGE_URL, MAIL_URL, PDF_URL, EXCEL_URL },
        ).catch(() => {});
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

    await recordUptimeCheck(
      { dbProbe, storageProbe, mailProbe, pdfProbe, excelProbe },
      { STORAGE_URL, MAIL_URL, PDF_URL, EXCEL_URL },
    );

    const rowCount = [dbProbe, storageProbe, mailProbe, pdfProbe, excelProbe].filter(Boolean).length + 1;
    return c.json({ ok: true, checked: rowCount });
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

  // PATCH /api/status/admin/incidents/:id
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

  // PATCH /api/status/admin/updates/:id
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
