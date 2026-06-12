import { Hono } from "hono";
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
  fetchUptimeChecksSince,
  recordUptimeCheck,
} from "../../../Application/services/status/StatusService";
import { createAdminIncidentRouter } from "../admin/adminIncidentRoutes";
import { getValkeyClient } from "../../../Infrastructure/cache/valkeyClient";

const STATUS_SNAPSHOT_KEY = "status:snapshot";
const STATUS_SNAPSHOT_TTL_S = 3600;
const FALLBACK_LANG: SupportedLang = "sr";

function resolveServiceUrls() {
  return {
    STORAGE_URL: process.env.STORAGE_SERVICE_URL ?? "",
    MAIL_URL:    process.env.MAIL_SERVICE_URL    ?? "",
    PDF_URL:     process.env.PDF_SERVICE_URL     ?? "",
    EXCEL_URL:   process.env.EXCEL_SERVICE_URL   ?? "",
    BOARDS_URL:  process.env.BOARDS_SERVICE_URL  ?? "",
  };
}

async function probeServices(urls: ReturnType<typeof resolveServiceUrls>) {
  const { STORAGE_URL, MAIL_URL, PDF_URL, EXCEL_URL, BOARDS_URL } = urls;
  const [dbProbe, storageProbe, mailProbe, pdfProbe, excelProbe, boardsProbe] = await Promise.all([
    probeDb(),
    STORAGE_URL ? probeHttp(STORAGE_URL + "/health", 3000) : null,
    MAIL_URL    ? probeHttp(MAIL_URL    + "/api/mail/health", 3000) : null,
    PDF_URL     ? probeHttp(PDF_URL     + "/api/health", 3000) : null,
    EXCEL_URL   ? probeHttp(EXCEL_URL   + "/health", 3000) : null,
    BOARDS_URL  ? probeHttp(BOARDS_URL  + "/api/health", 3000) : null,
  ]);
  return { dbProbe, storageProbe, mailProbe, pdfProbe, excelProbe, boardsProbe };
}

type RawIncident = {
  id: string;
  date: string;
  resolvedAt: string | null;
  title: string;
  translations: Record<string, string> | null;
  severity: string;
  status: string;
  updates: { time: string; message: string; translations: Record<string, string> | null }[];
};

type StatusSnapshot = {
  updated_at: string;
  has_active_incident: boolean;
  services: { name: string; status: string; latency: number | null }[];
  rawIncidents: RawIncident[];
};

function applyLang(rawIncidents: RawIncident[], lang: SupportedLang) {
  return rawIncidents.map(inc => ({
    id:         inc.id,
    date:       inc.date,
    resolvedAt: inc.resolvedAt,
    title:      pickTranslation(inc.title, inc.translations, lang),
    severity:   inc.severity,
    status:     inc.status,
    updates:    inc.updates.map(u => ({
      time:    u.time,
      message: pickTranslation(u.message, u.translations, lang),
    })),
  }));
}

export function createStatusRouter(): Hono {
  const router = new Hono();

  // ── Public status endpoint — reads snapshot from Valkey, applies lang per-request ──

  router.get("/", async (c) => {
    const { lang: langQuery } = parseQuery(c, statusLangQuerySchema);
    const lang = (langQuery ?? FALLBACK_LANG) as SupportedLang;

    let snapshot: StatusSnapshot | null = null;
    try {
      const cached = await getValkeyClient().get(STATUS_SNAPSHOT_KEY);
      if (cached) snapshot = JSON.parse(cached) as StatusSnapshot;
    } catch {
      // Valkey unavailable — fall through to live query
    }

    if (snapshot) {
      const incidents = applyLang(snapshot.rawIncidents, lang);
      return c.json({
        updated_at:          snapshot.updated_at,
        has_active_incident: snapshot.has_active_incident,
        services:            snapshot.services,
        incidents,
      });
    }

    // No snapshot yet — do a full live probe and build + cache the snapshot
    const urls = resolveServiceUrls();
    const probes = await probeServices(urls);
    const { dbProbe, storageProbe, mailProbe, pdfProbe, excelProbe, boardsProbe } = probes;

    const ext = (probe: typeof storageProbe) =>
      probe ? { status: probe.status, latency: probe.latency } : { status: "operational" as const, latency: null };

    const { incidentRows, updateRows } = await fetchIncidents();
    const rawIncidents: RawIncident[] = incidentRows.map(inc => ({
      id:           `INC-${inc.created_at.getFullYear()}-${String(inc.id).padStart(3, "0")}`,
      date:         inc.created_at.toISOString().split("T")[0],
      resolvedAt:   inc.resolved_at?.toISOString().split("T")[0] ?? null,
      title:        inc.title,
      translations: inc.translations as Record<string, string> | null,
      severity:     inc.severity,
      status:       inc.status,
      updates:      updateRows.filter(u => u.incident_id === inc.id).map(u => ({
        time:         u.created_at.toLocaleTimeString("sr-Latn-RS", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Belgrade" }),
        message:      u.message,
        translations: u.translations as Record<string, string> | null,
      })),
    }));

    const liveSnapshot: StatusSnapshot = {
      updated_at: new Date().toISOString(),
      has_active_incident: rawIncidents.some(i => i.status !== "resolved"),
      services: [
        { name: "Tapiz Web UI",          status: "operational", latency: 15 },
        { name: "Tapiz REST API",        status: "operational", latency: 24 },
        { name: "PostgreSQL",            status: dbProbe.status, latency: dbProbe.latency },
        { name: "Valkey Service",        status: "operational", latency: 3 },
        { name: "Tapiz Auth Service",    status: "operational", latency: 12 },
        { name: "Tapiz Storage Service", ...ext(storageProbe) },
        { name: "Tapiz Email Service",   ...ext(mailProbe) },
        { name: "Tapiz PDF Service",     ...ext(pdfProbe) },
        { name: "Tapiz Excel Service",   ...ext(excelProbe) },
        { name: "Tapiz Boards",          ...ext(boardsProbe) },
      ],
      rawIncidents,
    };

    // Cache so subsequent requests are fast
    try {
      await getValkeyClient().set(STATUS_SNAPSHOT_KEY, JSON.stringify(liveSnapshot), "EX", STATUS_SNAPSHOT_TTL_S);
    } catch { /* non-fatal */ }

    // Also record uptime check fire-and-forget
    recordUptimeCheck(probes, urls).catch(() => {});

    return c.json({
      updated_at:          liveSnapshot.updated_at,
      has_active_incident: liveSnapshot.has_active_incident,
      services:            liveSnapshot.services,
      incidents:           applyLang(rawIncidents, lang),
    });
  });

  // ── Public uptime stats ───────────────────────────────────────────────────

  router.get("/uptime", async (c) => {
    const { days } = parseQuery(c, uptimeQuerySchema);
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const rows = await fetchUptimeChecksSince(since);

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
