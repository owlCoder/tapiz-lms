import apiClient from "../../client/apiClient";
import { mailboxApi } from "../../client/generatedApi";
import { getTapizSdkConfig } from "../../config/sdkConfig";
import type {
  MailboxCreateAccountRequest,
  MailboxCreateAccountRequestImapSecurityEnum,
} from "../../generated/model/mailbox-create-account-request";
import type { MailboxSendRequest } from "../../generated/model/mailbox-send-request";
import type { MailboxSetFlagsRequest } from "../../generated/model/mailbox-set-flags-request";
import type { MailboxTestConnectionRequest } from "../../generated/model/mailbox-test-connection-request";

export type MailboxSecurity = MailboxCreateAccountRequestImapSecurityEnum;

export interface MailboxProviderPresetDto {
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

export interface MailboxAccountDto {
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
  status: "active" | "reauth_needed";
  createdAt: string;
  updatedAt: string;
}

export interface MailboxFolderDto {
  id: number;
  accountId: number;
  path: string;
  displayName: string;
  lastSeenUid: number;
}

export interface MailboxMessageDto {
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

export interface MailboxAttachmentMetaDto {
  index: number;
  filename: string;
  contentType: string;
  size: number;
}

export interface MailboxMessageBodyDto {
  html?: string;
  text?: string;
  attachments: MailboxAttachmentMetaDto[];
}

/** Body for creating a new mail account — `lmsUserId` is injected server-side from the JWT, never sent by the client. */
export type CreateMailboxAccountPayload = Omit<MailboxCreateAccountRequest, never>;

export type MailboxTestConnectionPayload = MailboxTestConnectionRequest;

export type MailboxSendPayload = MailboxSendRequest;

export type MailboxSetFlagsPayload = MailboxSetFlagsRequest;

/**
 * Delegates to the generated `MailboxApi` client (`client/generatedApi.ts`) — thin relay to
 * `tapiz-services/mailbox` via `apps/api`'s `mailbox` contract domain. Unwraps `.data` since
 * these are brand-new methods with no legacy raw-`AxiosResponse` consumers to preserve (unlike
 * `officeHoursService`/`licenseService`). `downloadAttachment` stays on a raw `apiClient` blob
 * request, same precedent as `billingService.downloadPdf`/`documentPdfService` — the generated
 * client types this response as `File`, which isn't a better fit than the existing blob-download
 * flow the rest of the SDK already uses.
 */
export const mailboxService = {
  getPresets: () => mailboxApi.mailboxPresets().then((r) => r.data.presets as MailboxProviderPresetDto[]),

  createAccount: (payload: CreateMailboxAccountPayload) =>
    mailboxApi.mailboxCreateAccount(payload as MailboxCreateAccountRequest).then((r) => r.data.account as MailboxAccountDto),

  listAccounts: () => mailboxApi.mailboxListAccounts().then((r) => r.data.accounts as MailboxAccountDto[]),

  deleteAccount: (accountId: number) => mailboxApi.mailboxDeleteAccount(accountId),

  testConnection: (payload: MailboxTestConnectionPayload) =>
    mailboxApi.mailboxTestConnection(payload).then((r) => r.data),

  listFolders: (accountId: number) =>
    mailboxApi.mailboxListFolders(accountId).then((r) => r.data.folders as MailboxFolderDto[]),

  sync: (accountId: number, folderId: number) =>
    mailboxApi.mailboxSync({ accountId, folderId }).then((r) => r.data),

  listMessages: (accountId: number, folderId: number, page = 1, pageSize = 25) =>
    mailboxApi.mailboxListMessages(accountId, folderId, page, pageSize).then((r) => ({
      ...r.data,
      messages: r.data.messages as MailboxMessageDto[],
    })),

  getMessageBody: (accountId: number, folderId: number, uid: number): Promise<MailboxMessageBodyDto> =>
    mailboxApi.mailboxGetMessageBody(uid, accountId, folderId).then((r) => ({
      ...r.data,
      attachments: r.data.attachments as MailboxAttachmentMetaDto[],
    })),

  setFlags: (accountId: number, folderId: number, uid: number, payload: MailboxSetFlagsPayload) =>
    mailboxApi.mailboxSetFlags(uid, accountId, folderId, payload).then((r) => r.data),

  deleteMessage: (accountId: number, folderId: number, uid: number, permanent = false) =>
    mailboxApi.mailboxDeleteMessage(uid, accountId, folderId, permanent),

  send: (payload: MailboxSendPayload) => mailboxApi.mailboxSend(payload).then((r) => r.data),

  /** Downloads one attachment as a blob and hands it to the configured download adapter. */
  async downloadAttachment(
    accountId: number,
    folderId: number,
    uid: number,
    index: number,
    filename: string,
  ): Promise<void> {
    const { downloads } = getTapizSdkConfig();
    const response = await apiClient.get(
      `/mailbox/messages/${uid}/attachments/${index}`,
      { params: { accountId, folderId }, responseType: "blob" },
    );
    await downloads.downloadBlob(response.data as Blob, filename);
  },

  /** Fetches one attachment as a blob without triggering a download — for inline preview (e.g. images). */
  async fetchAttachmentBlob(accountId: number, folderId: number, uid: number, index: number): Promise<Blob> {
    const response = await apiClient.get(
      `/mailbox/messages/${uid}/attachments/${index}`,
      { params: { accountId, folderId }, responseType: "blob" },
    );
    return response.data as Blob;
  },
};
