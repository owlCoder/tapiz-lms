import type {
  IMailboxServiceClient,
  MailboxAccount,
  MailboxAttachmentContent,
  MailboxCreateAccountInput,
  MailboxErrorReason,
  MailboxFolder,
  MailboxListMessagesResult,
  MailboxMessageBody,
  MailboxProviderPreset,
  MailboxSendInput,
  MailboxSendResult,
  MailboxSetFlagsInput,
  MailboxSyncResult,
  MailboxTestConnectionInput,
  MailboxTestConnectionResult,
} from "../../Domain/ports/IMailboxServiceClient";
import { MailboxServiceError } from "../../Domain/ports/IMailboxServiceClient";

export interface MailboxServiceClientConfig {
  baseUrl: string;
  secret: string;
}

const REQUEST_TIMEOUT_MS = 20_000;

/**
 * Server-to-server client to `tapiz-services/mailbox` — same shape as
 * `HttpFileStorageService`/`InvoiceMailClient`: base URL + shared secret header,
 * fetch-based, no retries/caching (mailbox service already owns that decision
 * where relevant, e.g. fetch-on-open sync).
 */
export class HttpMailboxServiceClient implements IMailboxServiceClient {
  constructor(private readonly config: MailboxServiceClientConfig) {}

  private get headers(): Record<string, string> {
    return { "x-api-secret": this.config.secret };
  }

  private get jsonHeaders(): Record<string, string> {
    return { ...this.headers, "Content-Type": "application/json" };
  }

  private async request(path: string, init: RequestInit): Promise<Response> {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);
    try {
      return await fetch(`${this.config.baseUrl}${path}`, { ...init, signal: ctrl.signal });
    } finally {
      clearTimeout(timeout);
    }
  }

  private async requestJson<T>(path: string, init: RequestInit): Promise<T> {
    const res = await this.request(path, init);
    if (!res.ok) {
      throw await this.toServiceError(res);
    }
    return res.json() as Promise<T>;
  }

  private async toServiceError(res: Response): Promise<MailboxServiceError> {
    const reason = await this.parseErrorReason(res);
    return new MailboxServiceError(reason, res.status);
  }

  private async parseErrorReason(res: Response): Promise<MailboxErrorReason> {
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error === "AUTH_FAILED" || body.error === "CONNECTION_FAILED" || body.error === "TIMEOUT" || body.error === "NOT_FOUND") {
        return body.error;
      }
    } catch {
      // Fall through to status-based mapping below.
    }
    if (res.status === 404) return "NOT_FOUND";
    if (res.status === 401) return "AUTH_FAILED";
    if (res.status === 408) return "TIMEOUT";
    return "CONNECTION_FAILED";
  }

  async getPresets(): Promise<MailboxProviderPreset[]> {
    const data = await this.requestJson<{ presets: MailboxProviderPreset[] }>("/api/mailbox/presets", {
      headers: this.headers,
    });
    return data.presets;
  }

  async createAccount(input: MailboxCreateAccountInput): Promise<MailboxAccount> {
    const data = await this.requestJson<{ account: MailboxAccount }>("/api/mailbox/accounts", {
      method: "POST",
      headers: this.jsonHeaders,
      body: JSON.stringify(input),
    });
    return data.account;
  }

  async listAccounts(lmsUserId: string): Promise<MailboxAccount[]> {
    const data = await this.requestJson<{ accounts: MailboxAccount[] }>(
      `/api/mailbox/accounts?lmsUserId=${encodeURIComponent(lmsUserId)}`,
      { headers: this.headers },
    );
    return data.accounts;
  }

  async deleteAccount(accountId: number): Promise<void> {
    const res = await this.request(`/api/mailbox/accounts/${accountId}`, {
      method: "DELETE",
      headers: this.headers,
    });
    if (!res.ok && res.status !== 404) {
      throw await this.toServiceError(res);
    }
  }

  async testConnection(input: MailboxTestConnectionInput): Promise<MailboxTestConnectionResult> {
    return this.requestJson<MailboxTestConnectionResult>("/api/mailbox/accounts/test-connection", {
      method: "POST",
      headers: this.jsonHeaders,
      body: JSON.stringify(input),
    });
  }

  async listFolders(accountId: number): Promise<MailboxFolder[]> {
    const data = await this.requestJson<{ folders: MailboxFolder[] }>(
      `/api/mailbox/folders?accountId=${accountId}`,
      { headers: this.headers },
    );
    return data.folders;
  }

  async syncMessages(accountId: number, folderId: number): Promise<MailboxSyncResult> {
    return this.requestJson<MailboxSyncResult>("/api/mailbox/messages/sync", {
      method: "POST",
      headers: this.jsonHeaders,
      body: JSON.stringify({ accountId, folderId }),
    });
  }

  async listMessages(accountId: number, folderId: number, page: number, pageSize: number): Promise<MailboxListMessagesResult> {
    const qs = new URLSearchParams({
      accountId: String(accountId),
      folderId: String(folderId),
      page: String(page),
      pageSize: String(pageSize),
    });
    return this.requestJson<MailboxListMessagesResult>(`/api/mailbox/messages?${qs}`, {
      headers: this.headers,
    });
  }

  async getMessageBody(accountId: number, folderId: number, uid: number): Promise<MailboxMessageBody> {
    const qs = new URLSearchParams({ accountId: String(accountId), folderId: String(folderId) });
    return this.requestJson<MailboxMessageBody>(`/api/mailbox/messages/${uid}/body?${qs}`, {
      headers: this.headers,
    });
  }

  async getMessageAttachment(accountId: number, folderId: number, uid: number, index: number): Promise<MailboxAttachmentContent> {
    const qs = new URLSearchParams({ accountId: String(accountId), folderId: String(folderId) });
    const res = await this.request(`/api/mailbox/messages/${uid}/attachments/${index}?${qs}`, {
      headers: this.headers,
    });
    if (!res.ok) {
      throw await this.toServiceError(res);
    }
    const disposition = res.headers.get("content-disposition") ?? "";
    const match = /filename="?([^"]+)"?/.exec(disposition);
    return {
      body: new Uint8Array(await res.arrayBuffer()),
      contentType: res.headers.get("content-type") ?? "application/octet-stream",
      filename: match ? decodeURIComponent(match[1]) : `attachment-${index}`,
    };
  }

  async setMessageFlags(accountId: number, folderId: number, uid: number, input: MailboxSetFlagsInput): Promise<void> {
    const qs = new URLSearchParams({ accountId: String(accountId), folderId: String(folderId) });
    await this.requestJson<{ success: true }>(`/api/mailbox/messages/${uid}/flags?${qs}`, {
      method: "PATCH",
      headers: this.jsonHeaders,
      body: JSON.stringify(input),
    });
  }

  async deleteMessage(accountId: number, folderId: number, uid: number, permanent = false): Promise<void> {
    const qs = new URLSearchParams({
      accountId: String(accountId),
      folderId: String(folderId),
      ...(permanent ? { permanent: "true" } : {}),
    });
    const res = await this.request(`/api/mailbox/messages/${uid}?${qs}`, {
      method: "DELETE",
      headers: this.headers,
    });
    if (!res.ok && res.status !== 404) {
      throw await this.toServiceError(res);
    }
  }

  async sendMessage(input: MailboxSendInput): Promise<MailboxSendResult> {
    return this.requestJson<MailboxSendResult>("/api/mailbox/send", {
      method: "POST",
      headers: this.jsonHeaders,
      body: JSON.stringify(input),
    });
  }
}
