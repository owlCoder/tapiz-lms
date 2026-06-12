import { sql, desc, inArray } from "drizzle-orm";
import { db } from "../../../Infrastructure/db/index";
import { incidents, incident_updates, uptime_checks } from "../../../Infrastructure/db/schema/status.schema";
import type { IncidentTranslations } from "../../../Infrastructure/db/schema/status.schema";

export type ServiceStatus = "operational" | "degraded" | "outage";

export type ProbeResult = {
  ok: boolean;
  latency: number | null;
  status: ServiceStatus;
};

export type IncidentRow = typeof incidents.$inferSelect;
export type IncidentUpdateRow = typeof incident_updates.$inferSelect;
type IncidentSeverity = "minor" | "major" | "critical";
type IncidentStatus = "investigating" | "identified" | "monitoring" | "resolved";

type CreateIncidentInput = {
  title: string;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
  updates?: { message: string }[];
};

type UpdateIncidentInput = {
  title?: string;
  severity?: IncidentSeverity;
  status?: IncidentStatus;
  resolvedAt?: string | null;
  translations?: Record<string, string>;
};

type CreateIncidentUpdateInput = {
  message: string;
};

type UpdateIncidentUpdateInput = {
  message?: string;
  translations?: Record<string, string>;
};

const FALLBACK_LANG = "sr";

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
  lang: string,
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
        .where(inArray(incident_updates.incident_id, incidentIds))
        .orderBy(desc(incident_updates.created_at))
    : [];

  return { incidentRows, updateRows };
}

export async function fetchUptimeChecksSince(since: Date): Promise<(typeof uptime_checks.$inferSelect)[]> {
  return db
    .select()
    .from(uptime_checks)
    .where(sql`${uptime_checks.checked_at} >= ${since}`);
}

export async function createIncident(body: CreateIncidentInput): Promise<number> {
  const [inc] = await db.insert(incidents).values({
    title:    body.title.trim(),
    severity: (body.severity ?? "minor") as "minor" | "major" | "critical",
    status:   (body.status ?? "investigating") as "investigating" | "identified" | "monitoring" | "resolved",
  }).returning({ id: incidents.id });

  if (body.updates?.length) {
    await db.insert(incident_updates).values(
      body.updates.map((update) => ({ incident_id: inc.id, message: update.message.trim() })),
    );
  }

  return inc.id;
}

export async function updateIncident(id: number, body: UpdateIncidentInput): Promise<void> {
  await db.update(incidents).set({
    ...(body.title        !== undefined && { title: body.title }),
    ...(body.severity     !== undefined && { severity: body.severity as "minor" | "major" | "critical" }),
    ...(body.status       !== undefined && { status: body.status as "investigating" | "identified" | "monitoring" | "resolved" }),
    ...(body.resolvedAt   !== undefined && { resolved_at: body.resolvedAt ? new Date(body.resolvedAt) : null }),
    ...(body.translations !== undefined && { translations: body.translations }),
  }).where(sql`${incidents.id} = ${id}`);
}

export async function deleteIncident(id: number): Promise<void> {
  await db.delete(incidents).where(sql`${incidents.id} = ${id}`);
}

export async function createIncidentUpdate(incidentId: number, body: CreateIncidentUpdateInput): Promise<number> {
  const [update] = await db.insert(incident_updates).values({
    incident_id: incidentId,
    message:     body.message.trim(),
  }).returning({ id: incident_updates.id });
  return update.id;
}

export async function updateIncidentUpdate(id: number, body: UpdateIncidentUpdateInput): Promise<void> {
  await db.update(incident_updates).set({
    ...(body.message      !== undefined && { message: body.message }),
    ...(body.translations !== undefined && { translations: body.translations }),
  }).where(sql`${incident_updates.id} = ${id}`);
}

export async function deleteIncidentUpdate(id: number): Promise<void> {
  await db.delete(incident_updates).where(sql`${incident_updates.id} = ${id}`);
}

export async function recordUptimeCheck(
  probes: {
    dbProbe: ProbeResult;
    storageProbe: ProbeResult | null;
    mailProbe: ProbeResult | null;
    pdfProbe: ProbeResult | null;
    excelProbe: ProbeResult | null;
    boardsProbe: ProbeResult | null;
  },
  serviceUrls: { STORAGE_URL: string; MAIL_URL: string; PDF_URL: string; EXCEL_URL: string; BOARDS_URL: string },
): Promise<void> {
  const { dbProbe, storageProbe, mailProbe, pdfProbe, excelProbe, boardsProbe } = probes;
  const { STORAGE_URL, MAIL_URL, PDF_URL, EXCEL_URL, BOARDS_URL } = serviceUrls;
  const now = new Date();

  const rows = [
    { service_name: "Tapiz REST API",  status: "up" as const,                                          response_time_ms: dbProbe.latency ?? null },
    { service_name: "PostgreSQL",      status: dbProbe.ok ? "up" as const : "down" as const,           response_time_ms: dbProbe.latency ?? null },
    ...(STORAGE_URL ? [{ service_name: "Tapiz Storage Service", status: storageProbe!.ok ? "up" as const : "down" as const, response_time_ms: storageProbe!.latency ?? null }] : []),
    ...(MAIL_URL    ? [{ service_name: "Tapiz Email Service",   status: mailProbe!.ok    ? "up" as const : "down" as const, response_time_ms: mailProbe!.latency    ?? null }] : []),
    ...(PDF_URL     ? [{ service_name: "Tapiz PDF Service",     status: pdfProbe!.ok     ? "up" as const : "down" as const, response_time_ms: pdfProbe!.latency     ?? null }] : []),
    ...(EXCEL_URL   ? [{ service_name: "Tapiz Excel Service",   status: excelProbe!.ok   ? "up" as const : "down" as const, response_time_ms: excelProbe!.latency   ?? null }] : []),
    ...(BOARDS_URL  ? [{ service_name: "Tapiz Boards",          status: boardsProbe!.ok  ? "up" as const : "down" as const, response_time_ms: boardsProbe!.latency  ?? null }] : []),
  ];

  await db.insert(uptime_checks).values(rows.map(r => ({ ...r, checked_at: now })));
}
