export interface TranscriptPdfPayload {
  student: { name: string; indexNumber: string };
  subjects: Array<{
    subjectName: string;
    subjectCode: string;
    sheetCount: number;
    attendedAllTime: number;
    totalSessionsAllTime: number;
    examsRegistered: number;
    examsPassed: number;
    examsUpcoming: number;
  }>;
}

const TIMEOUT_MS = 30_000;

/** Server-to-server call to the PDF service; the shared secret never reaches a browser. */
export class TranscriptPdfClient {
  constructor(private readonly config: { baseUrl: string; secret: string }) {}

  isEnabled(): boolean {
    return Boolean(this.config.baseUrl && this.config.secret);
  }

  async render(payload: TranscriptPdfPayload): Promise<Uint8Array> {
    const response = await fetch(`${this.config.baseUrl}/api/pdf/transcript`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-secret": this.config.secret },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`PDF service error ${response.status}`);
    return new Uint8Array(await response.arrayBuffer());
  }
}
