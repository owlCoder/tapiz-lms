import { env } from "../../../lib/env";
import { ensureFreshToken } from "../../../services/apiClient";
import type { TiptapDoc } from "../models/DocumentContent";
import type { HeaderConfig, FooterConfig } from "../models/DocumentConfig";

const PDF_API = env.VITE_PDF_API_URL;

interface DocumentPdfPayload {
  title: string;
  content: TiptapDoc;
  header?: HeaderConfig;
  footer?: FooterConfig;
}

/**
 * Generates the document PDF by calling tapiz-pdf-api directly with the user's JWT (decision 10),
 * bypassing rest-api. pdf-api verifies the token with the shared JWT_SECRET. Triggers a download.
 */
export async function downloadDocumentPdf(payload: DocumentPdfPayload): Promise<void> {
  // Proactively refresh the JWT (same mechanism as apiClient) so a near-expiry token doesn't 401.
  const token = await ensureFreshToken();
  const response = await fetch(`${PDF_API}/api/pdf/document`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? `HTTP ${response.status}`);
  }
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = `${payload.title || "dokument"}.pdf`;
  a.click();
  URL.revokeObjectURL(objectUrl);
}
