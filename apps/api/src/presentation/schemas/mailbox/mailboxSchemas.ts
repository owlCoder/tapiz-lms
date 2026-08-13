import { z } from "zod";

/**
 * Request-side Zod schemas for the `mailbox` domain — mirrors
 * `tapiz-services/mailbox`'s `src/models/*Schemas.ts` field-for-field
 * (`apps/api` is a thin relay, not a place to reinterpret the wire shape).
 * `lmsUserId`/`accountId` ownership is enforced separately in the route
 * handler (see `mailboxRoutes.ts`), never trusted from the client body.
 */

export const mailboxSecuritySchema = z.enum(["SSL_TLS", "STARTTLS", "NONE"]);

const mailboxConnectionParamsSchema = z.object({
  imapHost: z.string().min(1).max(255),
  imapPort: z.int().min(1).max(65535),
  imapSecurity: mailboxSecuritySchema,
  smtpHost: z.string().min(1).max(255),
  smtpPort: z.int().min(1).max(65535),
  smtpSecurity: mailboxSecuritySchema,
  username: z.string().min(1).max(320),
  imapPassword: z.string().min(1),
  smtpPassword: z.string().min(1).optional(),
});

export const createMailboxAccountBodySchema = mailboxConnectionParamsSchema.extend({
  email: z.string().email().max(320),
  displayName: z.string().max(191).optional(),
});

export const mailboxTestConnectionBodySchema = z.union([
  mailboxConnectionParamsSchema,
  z.object({ accountId: z.int().positive() }),
]);

export const mailboxAccountIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const mailboxAccountIdQuerySchema = z.object({
  accountId: z.coerce.number().int().positive(),
});

export const mailboxSyncBodySchema = z.object({
  accountId: z.int().positive(),
  folderId: z.int().positive(),
});

export const mailboxListMessagesQuerySchema = z.object({
  accountId: z.coerce.number().int().positive(),
  folderId: z.coerce.number().int().positive(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export const mailboxMessageRefQuerySchema = z.object({
  accountId: z.coerce.number().int().positive(),
  folderId: z.coerce.number().int().positive(),
});

export const mailboxDeleteMessageQuerySchema = mailboxMessageRefQuerySchema.extend({
  permanent: z.coerce.boolean().optional().default(false),
});

export const mailboxUidParamSchema = z.object({
  uid: z.coerce.number().int().positive(),
});

export const mailboxAttachmentParamSchema = z.object({
  uid: z.coerce.number().int().positive(),
  index: z.coerce.number().int().min(0),
});

export const mailboxSetFlagsBodySchema = z.object({
  seen: z.boolean().optional(),
  flagged: z.boolean().optional(),
});

const mailboxSendAttachmentSchema = z.object({
  filename: z.string().min(1).max(255),
  contentType: z.string().min(1).max(191),
  contentBase64: z.string().min(1),
});

export const mailboxSendBodySchema = z
  .object({
    accountId: z.int().positive(),
    to: z.array(z.string().email()).min(1),
    cc: z.array(z.string().email()).optional(),
    bcc: z.array(z.string().email()).optional(),
    subject: z.string().max(998),
    html: z.string().optional(),
    text: z.string().optional(),
    inReplyTo: z.string().optional(),
    references: z.array(z.string()).optional(),
    attachments: z.array(mailboxSendAttachmentSchema).max(20).optional(),
  })
  .refine((data) => Boolean(data.html) || Boolean(data.text), {
    message: "Either html or text body is required",
    path: ["html"],
  });
