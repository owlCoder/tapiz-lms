import { z } from "zod";
import { mailboxSecuritySchema } from "../../schemas/mailbox/mailboxSchemas";

/** Mirrors `tapiz-services/mailbox`'s `ProviderPreset` (`src/core/providerPresets.ts`). */
export const mailboxPresetSchema = z.object({
  id: z.string(),
  label: z.string(),
  imapHost: z.string().nullable(),
  imapPort: z.int().nullable(),
  imapSecurity: mailboxSecuritySchema.nullable(),
  smtpHost: z.string().nullable(),
  smtpPort: z.int().nullable(),
  smtpSecurity: mailboxSecuritySchema.nullable(),
  notes: z.string().optional(),
});

export const mailboxPresetsResultSchema = z.object({
  presets: z.array(mailboxPresetSchema),
});

/** Mirrors `tapiz-services/mailbox`'s `PublicAccount` — never includes credentials. */
export const mailboxAccountSchema = z.object({
  id: z.int(),
  lmsUserId: z.string(),
  email: z.string(),
  displayName: z.string().nullable(),
  imapHost: z.string(),
  imapPort: z.int(),
  imapSecurity: mailboxSecuritySchema,
  smtpHost: z.string(),
  smtpPort: z.int(),
  smtpSecurity: mailboxSecuritySchema,
  username: z.string(),
  status: z.enum(["active", "reauth_needed"]),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const mailboxAccountResultSchema = z.object({
  account: mailboxAccountSchema,
});

export const mailboxAccountListResultSchema = z.object({
  accounts: z.array(mailboxAccountSchema),
});

export const mailboxTestConnectionResultSchema = z.object({
  imapOk: z.boolean(),
  smtpOk: z.boolean(),
  error: z.enum(["AUTH_FAILED", "CONNECTION_FAILED", "TIMEOUT"]).optional(),
});

export const mailboxFolderSchema = z.object({
  id: z.int(),
  accountId: z.int(),
  path: z.string(),
  displayName: z.string(),
  lastSeenUid: z.int(),
});

export const mailboxFolderListResultSchema = z.object({
  folders: z.array(mailboxFolderSchema),
});

export const mailboxSyncResultSchema = z.object({
  syncedCount: z.int(),
  lastSeenUid: z.int(),
});

export const mailboxMessageSchema = z.object({
  id: z.int(),
  uid: z.int(),
  fromAddress: z.string(),
  fromName: z.string().nullable(),
  subject: z.string().nullable(),
  messageDate: z.string().nullable(),
  flags: z.array(z.string()),
  snippet: z.string().nullable(),
  hasAttachments: z.boolean(),
});

export const mailboxMessageListResultSchema = z.object({
  messages: z.array(mailboxMessageSchema),
  page: z.int(),
  pageSize: z.int(),
  total: z.int(),
});

export const mailboxAttachmentMetaSchema = z.object({
  index: z.int(),
  filename: z.string(),
  contentType: z.string(),
  size: z.int(),
});

export const mailboxMessageBodyResultSchema = z.object({
  html: z.string().optional(),
  text: z.string().optional(),
  attachments: z.array(mailboxAttachmentMetaSchema),
});

export const mailboxSuccessResultSchema = z.object({
  success: z.literal(true),
});

export const mailboxSendResultSchema = z.object({
  success: z.literal(true),
  messageId: z.string(),
});
