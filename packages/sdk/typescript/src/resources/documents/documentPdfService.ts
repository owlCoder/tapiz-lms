import { ensureFreshToken } from "../../client/apiClient";
import { getTapizSdkConfig } from "../../config/sdkConfig";
import { TapizApiError } from "../../errors/TapizApiError";
import type { HeaderConfig, FooterConfig } from "../../contracts/documents/models/DocumentConfig";
import type { TiptapDoc } from "../../contracts/documents/models/DocumentContent";

interface DocumentPdfPayload {
  title: string;
  content: TiptapDoc;
  header?: HeaderConfig;
  footer?: FooterConfig;
}

export async function downloadDocumentPdf(payload: DocumentPdfPayload): Promise<void> {
  const token = await ensureFreshToken();
  const { baseUrls, downloads } = getTapizSdkConfig();
  const response = await fetch(`${baseUrls.restApi}/documents/export/pdf`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const details = await response.json().catch(() => undefined);
    const message = details && typeof details === "object" && typeof (details as { error?: unknown }).error === "string"
      ? (details as { error: string }).error
      : `Tapiz document PDF export failed with status ${response.status}`;
    throw new TapizApiError({ message, status: response.status, details });
  }

  await downloads.downloadBlob(await response.blob(), `${payload.title || "dokument"}.pdf`);
}
