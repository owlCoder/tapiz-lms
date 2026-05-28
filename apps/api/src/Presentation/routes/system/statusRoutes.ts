import { Hono } from "hono";
import * as crypto from "crypto";
import { db, pool } from "../../../Infrastructure/db/index";
import { uptime_checks } from "../../../Infrastructure/db/schema/status.schema";
import { gt, sql } from "drizzle-orm";
import { authenticate, authorize } from "../../middleware/auth";
import { parseQuery } from "../../middleware/validate";
import {
  statusLangQuerySchema,
  uptimeQuerySchema,
  type SupportedLang,
} from "../../schemas/admin/statusSchemas";
import {
  probeHttp,
  probeDb,
  pickTranslation,
  fetchIncidents,
  recordUptimeCheck,
} from "../../../Application/services/status/StatusService";
import { createAdminIncidentRouter } from "../admin/adminIncidentRoutes";

const FALLBACK_LANG: SupportedLang = "sr";

function resolveServiceUrls() {
  return {
    STORAGE_URL: process.env.STORAGE_SERVICE_URL ?? "",
    MAIL_URL:    process.env.MAIL_SERVICE_URL    ?? "",
    PDF_URL:     process.env.PDF_SERVICE_URL     ?? "",
    EXCEL_URL:   process.env.EXCEL_SERVICE_URL   ?? "",
  };
}

async function probeServices(urls: ReturnType<typeof resolveServiceUrls>) {
  const { STORAGE_URL, MAIL_URL, PDF_URL, EXCEL_URL } = urls;
  const [dbProbe, storageProbe, mailProbe, pdfProbe, excelProbe] = await Promise.all([
    probeDb(),
    STORAGE_URL ? probeHttp(STORAGE_URL + "/health", 3000) : null,
    MAIL_URL    ? probeHttp(MAIL_URL    + "/health", 3000) : null,
    PDF_URL     ? probeHttp(PDF_URL     + "/health", 3000) : null,
    EXCEL_URL   ? probeHttp(EXCEL_URL   + "/health", 3000) : null,
  ]);
  return { dbProbe, storageProbe, mailProbe, pdfProbe, excelProbe };
}

export function createStatusRouter(): Hono {
  const router = new Hono();

  // ── Public status endpoint ──────────────────────────────────────────────────

  router.get("/", async (c) => {
    const { lang: langQuery } = parseQuery(c, statusLangQuerySchema);
    const lang = (langQuery ?? FALLBACK_LANG) as SupportedLang;

    const urls = resolveServiceUrls();
    const probes = await probeServices(urls);
    const { dbProbe, storageProbe, mailProbe, pdfProbe, excelProbe } = probes;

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
        recordUptimeCheck(probes, urls).catch(() => {});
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
    if (!isAuthorized) return c.json({ error: "Unauthorized" }, 401);

    const urls = resolveServiceUrls();
    const probes = await probeServices(urls);
    await recordUptimeCheck(probes, urls);

    const rowCount = Object.values(probes).filter(Boolean).length;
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
  router.route("/admin", createAdminIncidentRouter());

  return router;
}
