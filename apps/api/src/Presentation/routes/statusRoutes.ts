import { Hono } from "hono";
import { sql } from "drizzle-orm";
import { db, pool } from "../../Infrastructure/db/index";
import { incidents, incident_updates } from "../../Infrastructure/db/schema/status.schema";
import { desc } from "drizzle-orm";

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

export function createStatusRouter(): Hono {
  const router = new Hono();

  router.get("/", async (c) => {
    const STORAGE_URL = process.env.STORAGE_SERVICE_URL ?? "";
    const MAIL_URL    = process.env.MAIL_SERVICE_URL    ?? "";
    const PDF_URL     = process.env.PDF_SERVICE_URL     ?? "";
    const EXCEL_URL   = process.env.EXCEL_SERVICE_URL   ?? "";

    // Probe DB directly; probe external microservices only when URLs are set.
    // Web app, REST API, QR, 2FA are all backed by the same process — report
    // their health based on the DB probe (if DB is up, so are they).
    const [dbProbe, storageProbe, mailProbe, pdfProbe, excelProbe] = await Promise.all([
      probeDb(),
      STORAGE_URL ? probeHttp(STORAGE_URL + "/health", 3000) : null,
      MAIL_URL    ? probeHttp(MAIL_URL    + "/health", 3000) : null,
      PDF_URL     ? probeHttp(PDF_URL     + "/health", 3000) : null,
      EXCEL_URL   ? probeHttp(EXCEL_URL   + "/health", 3000) : null,
    ]);

    // Helper to build a service entry for unconfigured external services
    const ext = (probe: typeof storageProbe) =>
      probe ? { status: probe.status, latency: probe.latency } : { status: "operational" as const, latency: null };

    const services = [
      { name: "Web aplikacija",      status: dbProbe.status,    latency: dbProbe.latency },
      { name: "REST API",            status: dbProbe.status,    latency: dbProbe.latency },
      { name: "Baza podataka",       status: dbProbe.status,    latency: dbProbe.latency },
      { name: "QR evidencija",       status: dbProbe.status,    latency: dbProbe.latency },
      { name: "Autentikacija (2FA)", status: dbProbe.status,    latency: dbProbe.latency },
      { name: "Storage servis",      ...ext(storageProbe) },
      { name: "Email notifikacije",  ...ext(mailProbe) },
      { name: "PDF servis",          ...ext(pdfProbe) },
      { name: "Excel servis",        ...ext(excelProbe) },
    ];

    // Fetch incidents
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

    const incidentsOut = incidentRows.map(inc => ({
      id:         `INC-${inc.created_at.getFullYear()}-${String(inc.id).padStart(3, "0")}`,
      date:       inc.created_at.toISOString().split("T")[0],
      resolvedAt: inc.resolved_at?.toISOString().split("T")[0] ?? null,
      title:      inc.title,
      severity:   inc.severity,
      status:     inc.status,
      updates:    updateRows
        .filter(u => u.incident_id === inc.id)
        .map(u => ({
          time:    u.created_at.toLocaleTimeString("sr-Latn-RS", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Belgrade" }),
          message: u.message,
        })),
    }));

    const hasActiveIncident = incidentsOut.some(i => i.status !== "resolved");

    return c.json({
      updated_at:          new Date().toISOString(),
      has_active_incident: hasActiveIncident,
      services,
      pool: {
        total:  pool.totalCount ?? 0,
        active: pool.totalCount !== undefined && pool.idleCount !== undefined ? pool.totalCount - pool.idleCount : 0,
      },
      incidents: incidentsOut,
    });
  });

  return router;
}
