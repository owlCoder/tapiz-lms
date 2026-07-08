/**
 * Wire DTOs mirroring `tapiz-services/mailbox`'s response shapes exactly
 * (`src/models/*Schemas.ts`, `src/db/schema.ts`, `src/core/providerPresets.ts`).
 * `apps/api` is a thin relay — these types intentionally stay 1:1 with the
 * upstream service's public shapes, not remapped/renamed.
 */

export type MailboxSecurity = "SSL_TLS" | "STARTTLS" | "NONE";

export interface MailboxProviderPreset {
  id: string;
  label: string;
  imapHost: string | null;
  imapPort: number | null;
  imapSecurity: MailboxSecurity | null;
  smtpHost: string | null;
  smtpPort: number | null;
  smtpSecurity: MailboxSecurity | null;
  notes?: string;
}

export type MailboxAccountStatus = "active" | "reauth_needed";

export interface MailboxAccount {
  id: number;
  lmsUserId: string;
  email: string;
  displayName: string | null;
  imapHost: string;
  imapPort: number;
  imapSecurity: MailboxSecurity;
  smtpHost: string;
  smtpPort: number;
  smtpSecurity: MailboxSecurity;
  username: string;
  status: MailboxAccountStatus;
  createdAt: string;
  updatedAt: string;
}

export interface MailboxCreateAccountInput {
  lmsUserId: string;
  email: string;
  displayName?: string;
  imapHost: string;
  imapPort: number;
  imapSecurity: MailboxSecurity;
  smtpHost: string;
  smtpPort: number;
  smtpSecurity: MailboxSecurity;
  username: string;
  imapPassword: string;
  smtpPassword?: string;
}

export type MailboxTestConnectionInput =
  | {
      imapHost: string;
      imapPort: number;
      imapSecurity: MailboxSecurity;
      smtpHost: string;
      smtpPort: number;
      smtpSecurity: MailboxSecurity;
      username: string;
      imapPassword: string;
      smtpPassword?: string;
    }
  | { accountId: number };

export type MailboxConnectionErrorReason = "AUTH_FAILED" | "CONNECTION_FAILED" | "TIMEOUT";

export interface MailboxTestConnectionResult {
  imapOk: boolean;
  smtpOk: boolean;
  error?: MailboxConnectionErrorReason;
}

export interface MailboxFolder {
  id: number;
  accountId: number;
  path: string;
  displayName: string;
  lastSeenUid: number;
}

export interface MailboxSyncResult {
  syncedCount: number;
  lastSeenUid: number;
}

export interface MailboxMessage {
  id: number;
  uid: number;
  fromAddress: string;
  fromName: string | null;
  subject: string | null;
  messageDate: string | null;
  flags: string[];
  snippet: string | null;
  hasAttachments: boolean;
}

export interface MailboxListMessagesResult {
  messages: MailboxMessage[];
  page: number;
  pageSize: number;
  total: number;
}

export interface MailboxAttachmentMeta {
  index: number;
  filename: string;
  contentType: string;
  size: number;
}

export interface MailboxMessageBody {
  html?: string;
  text?: string;
  attachments: MailboxAttachmentMeta[];
}

export interface MailboxAttachmentContent {
  body: Uint8Array;
  contentType: string;
  filename: string;
}

export interface MailboxSetFlagsInput {
  seen?: boolean;
  flagged?: boolean;
}

export interface MailboxSendAttachment {
  filename: string;
  contentType: string;
  contentBase64: string;
}

export interface MailboxSendInput {
  accountId: number;
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  html?: string;
  text?: string;
  inReplyTo?: string;
  references?: string[];
  attachments?: MailboxSendAttachment[];
}

export interface MailboxSendResult {
  success: true;
  messageId: string;
}

/** Safe error taxonomy relayed verbatim from the mailbox service — never invent new reasons here. */
export type MailboxErrorReason = MailboxConnectionErrorReason | "NOT_FOUND";

/** Thrown by `IMailboxServiceClient` methods on a non-2xx response from the mailbox service. */
export class MailboxServiceError extends Error {
  constructor(
    public readonly reason: MailboxErrorReason,
    public readonly status: number,
  ) {
    super(`Mailbox service error: ${reason} (${status})`);
  }
}

/**
 * Server-to-server client to `tapiz-services/mailbox` — mirrors `IFileStorageProvider`'s
 * role for the storage service. `apps/api` only relays through this; all business logic
 * (IMAP/SMTP, encryption, sanitization) lives in the mailbox service itself.
 */
export interface IMailboxServiceClient {
  getPresets(): Promise<MailboxProviderPreset[]>;

  createAccount(input: MailboxCreateAccountInput): Promise<MailboxAccount>;
  listAccounts(lmsUserId: string): Promise<MailboxAccount[]>;
  deleteAccount(accountId: number): Promise<void>;
  testConnection(input: MailboxTestConnectionInput): Promise<MailboxTestConnectionResult>;

  listFolders(accountId: number): Promise<MailboxFolder[]>;

  syncMessages(accountId: number, folderId: number): Promise<MailboxSyncResult>;
  listMessages(accountId: number, folderId: number, page: number, pageSize: number): Promise<MailboxListMessagesResult>;
  getMessageBody(accountId: number, folderId: number, uid: number): Promise<MailboxMessageBody>;
  getMessageAttachment(accountId: number, folderId: number, uid: number, index: number): Promise<MailboxAttachmentContent>;
  setMessageFlags(accountId: number, folderId: number, uid: number, input: MailboxSetFlagsInput): Promise<void>;
  deleteMessage(accountId: number, folderId: number, uid: number, permanent?: boolean): Promise<void>;

  sendMessage(input: MailboxSendInput): Promise<MailboxSendResult>;
}
