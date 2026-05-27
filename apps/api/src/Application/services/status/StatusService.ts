import { sql, desc, gt, lt } from "drizzle-orm";
import { db } from "../../../Infrastructure/db/index";
import { incidents, incident_updates, uptime_checks, type IncidentTranslations } from "../../../Infrastructure/db/schema/status.schema";

export type ServiceStatus = "operational" | "degraded" | "outage";
export type SupportedLang = "sr" | "en" | "sr-Cyrl";

export type ProbeResult = {
  ok: boolean;
  latency: number | null;
  status: ServiceStatus;
};

export type IncidentRow = typeof incidents.$inferSelect;
export type IncidentUpdateRow = typeof incident_updates.$inferSelect;

const FALLBACK_LANG: SupportedLang = "sr";

export async function probeHttp(url: string, degradedMs = 3000): Promise<ProbeResult> {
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

export async function probeDb(): Promise<ProbeResult> {
  const start = Date.now();
  try {
    await db.execute(sql`SELECT 1`);
    const latency = Date.now() - start;
    return { ok: true, latency, status: latency > 2000 ? "degraded" : "operational" };
  } catch {
    return { ok: false, latency: null, status: "outage" };
  }
}

export function pickTranslation(
  original: string,
  translations: IncidentTranslations | null | undefined,
  lang: SupportedLang,
): string {
  if (lang === FALLBACK_LANG || !translations) return original;
  return (translations as Record<string, string>)[lang] ?? original;
}

export async function fetchIncidents(): Promise<{
  incidentRows: IncidentRow[];
  updateRows: IncidentUpdateRow[];
}> {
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

export async function recordUptimeCheck(
  probes: {
    dbProbe: ProbeResult;
    storageProbe: ProbeResult | null;
    mailProbe: ProbeResult | null;
    pdfProbe: ProbeResult | null;
    excelProbe: ProbeResult | null;
  },
  serviceUrls: { STORAGE_URL: string; MAIL_URL: string; PDF_URL: string; EXCEL_URL: string },
): Promise<void> {
  const { dbProbe, storageProbe, mailProbe, pdfProbe, excelProbe } = probes;
  const { STORAGE_URL, MAIL_URL, PDF_URL, EXCEL_URL } = serviceUrls;
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const rows = [
    { service_name: "Tapiz REST API",  status: "up" as const,                                          response_time_ms: dbProbe.latency ?? null },
    { service_name: "PostgreSQL",      status: dbProbe.ok ? "up" as const : "down" as const,           response_time_ms: dbProbe.latency ?? null },
    ...(STORAGE_URL ? [{ service_name: "Tapiz Storage Service", status: storageProbe!.ok ? "up" as const : "down" as const, response_time_ms: storageProbe!.latency ?? null }] : []),
    ...(MAIL_URL    ? [{ service_name: "Tapiz Email Service",   status: mailProbe!.ok    ? "up" as const : "down" as const, response_time_ms: mailProbe!.latency    ?? null }] : []),
    ...(PDF_URL     ? [{ service_name: "Tapiz PDF Service",     status: pdfProbe!.ok     ? "up" as const : "down" as const, response_time_ms: pdfProbe!.latency     ?? null }] : []),
    ...(EXCEL_URL   ? [{ service_name: "Tapiz Excel Service",   status: excelProbe!.ok   ? "up" as const : "down" as const, response_time_ms: excelProbe!.latency   ?? null }] : []),
  ];

  await db.delete(uptime_checks).where(lt(uptime_checks.checked_at, thirtyDaysAgo));
  await db.insert(uptime_checks).values(rows.map(r => ({ ...r, checked_at: now })));
}
