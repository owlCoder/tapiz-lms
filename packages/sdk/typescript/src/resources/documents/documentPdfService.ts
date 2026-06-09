import { ensureFreshToken } from "../../client/apiClient";
import { getTapizSdkConfig } from "../../config/sdkConfig";
import type { TiptapDoc } from "../../contracts/documents/models/DocumentContent";
import type { HeaderConfig, FooterConfig } from "../../contracts/documents/models/DocumentConfig";


interface DocumentPdfPayload {
  title: string;
  content: TiptapDoc;
  header?: HeaderConfig;
  footer?: FooterConfig;
}

/** Generates the document PDF via rest-api so auth stays centralized in one service. */
export async function downloadDocumentPdf(payload: DocumentPdfPayload): Promise<void> {
  const token = await ensureFreshToken();
  const response = await fetch(`${getTapizSdkConfig().baseUrls.restApi}/documents/export/pdf`, {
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
