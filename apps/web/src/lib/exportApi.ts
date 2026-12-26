// Shared "POST payload -> blob -> trigger browser download" helper for the standalone
// pdf/excel export microservices (tapiz-services/pdf, tapiz-services/excel) — these are
// separate HTTP services from apps/api, so they are intentionally not behind @tapizlabs/sdk.
import { startSpan } from "@tapizlabs/telemetry";
import { ensureFreshToken } from "@tapizlabs/sdk/client";

/** Both services accept only the signed-in user's own access token from the browser. */
export async function exportRequestHeaders(): Promise<Record<string, string>> {
  const token = await ensureFreshToken();
  return { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

export async function fetchExportBlob(url: string, payload: unknown, spanName?: string): Promise<Blob> {
  const run = async () => {
    const response = await fetch(url, {
      method: "POST",
      headers: await exportRequestHeaders(),
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error((err as { error?: string }).error ?? `HTTP ${response.status}`);
    }

    return await response.blob();
  };

  return spanName ? startSpan(spanName, run) : run();
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function fetchAndDownloadExport(url: string, payload: unknown, filename: string, spanName?: string): Promise<void> {
  const blob = await fetchExportBlob(url, payload, spanName);
  downloadBlob(blob, filename);
}
