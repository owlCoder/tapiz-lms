import type { SisAdapter, SisRosterPage } from "./sisAdapter";
import { normalizeRoster } from "./sisAdapter";

function safeUrl(baseUrl: string, endpointPath: string, since?: string | null): string {
  const url = new URL(endpointPath || "/students", baseUrl);
  if (since) url.searchParams.set("updatedSince", since);
  if (url.protocol !== "https:" && process.env.SIS_SYNC_ALLOW_HTTP !== "true") throw new Error("SIS endpoint must use HTTPS");
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host === "[::1]" || host === "0.0.0.0" || /^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) || /^169\.254\./.test(host) || /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) || /^\[?(fc|fd|fe80):/i.test(host)) throw new Error("SIS endpoint resolves to a private address");
  return url.toString();
}

export class GenericRestSisAdapter implements SisAdapter {
  constructor(private readonly baseUrl: string, private readonly endpointPath: string, private readonly credentials: Record<string, string>, private readonly fieldMapping: Record<string, string> = {}) {}

  private async request(since?: string | null): Promise<SisRosterPage> {
    const headers: Record<string, string> = { accept: "application/json" };
    if (this.credentials.apiKey) headers.authorization = `Bearer ${this.credentials.apiKey}`;
    if (this.credentials.token) headers.authorization = `Bearer ${this.credentials.token}`;
    if (this.credentials.username && this.credentials.password) headers.authorization = `Basic ${Buffer.from(`${this.credentials.username}:${this.credentials.password}`).toString("base64")}`;
    const response = await fetch(safeUrl(this.baseUrl, this.endpointPath, since), { headers, redirect: "error", signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`SIS endpoint returned HTTP ${response.status}`);
    const body: unknown = await response.json();
    if (Array.isArray(body)) return normalizeRoster(body, this.fieldMapping);
    if (!body || typeof body !== "object") throw new Error("SIS response must be an array or object");
    const record = body as Record<string, unknown>;
    const values = Array.isArray(record.students) ? record.students : Array.isArray(record.data) ? record.data : null;
    if (!values) throw new Error("SIS response must contain students or data");
    const roster = normalizeRoster(values, this.fieldMapping);
    const cursor = record.nextCursor == null ? null : String(record.nextCursor);
    return { ...roster, cursor };
  }

  async test(): Promise<SisRosterPage> { return this.request(); }
  async fetch(since?: string | null): Promise<SisRosterPage> { return this.request(since); }
}
