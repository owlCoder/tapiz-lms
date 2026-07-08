import {
  mysqlTable,
  int,
  bigint,
  varchar,
  text,
  boolean,
  json,
  datetime,
  timestamp,
  mysqlEnum,
  uniqueIndex,
  index,
} from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

/**
 * Mailbox service DB — owns its own MySQL database, separate from LMS.
 * `lmsUserId` is an opaque external identity string (LMS SSO subject); this
 * service never joins against LMS tables, it only stores the id as a tag.
 */

export const accountStatusEnum = ["active", "reauth_needed"] as const;
export const mailSecurityEnum = ["SSL_TLS", "STARTTLS", "NONE"] as const;

export const accounts = mysqlTable(
  "accounts",
  {
    id: int("id").autoincrement().primaryKey(),
    lmsUserId: varchar("lms_user_id", { length: 191 }).notNull(),
    email: varchar("email", { length: 320 }).notNull(),
    displayName: varchar("display_name", { length: 191 }),

    imapHost: varchar("imap_host", { length: 255 }).notNull(),
    imapPort: int("imap_port").notNull(),
    imapSecurity: mysqlEnum("imap_security", mailSecurityEnum).notNull(),

    smtpHost: varchar("smtp_host", { length: 255 }).notNull(),
    smtpPort: int("smtp_port").notNull(),
    smtpSecurity: mysqlEnum("smtp_security", mailSecurityEnum).notNull(),

    username: varchar("username", { length: 320 }).notNull(),

    // AES-256-GCM ciphertext blob — see src/core/crypto.ts for wire format.
    // Contains the JSON { imapPassword, smtpPassword? } plaintext once decrypted.
    credentialsEnc: text("credentials_enc").notNull(),

    status: mysqlEnum("status", accountStatusEnum).notNull().default("active"),

    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .onUpdateNow(),
  },
  (table) => [index("accounts_lms_user_id_idx").on(table.lmsUserId)],
);

export const folders = mysqlTable(
  "folders",
  {
    id: int("id").autoincrement().primaryKey(),
    accountId: int("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),

    // IMAP folder path, e.g. "INBOX", "INBOX.Sent".
    path: varchar("path", { length: 500 }).notNull(),
    displayName: varchar("display_name", { length: 191 }).notNull(),

    // Sync cursor for agent 2's incremental fetch (highest UID seen so far).
    lastSeenUid: bigint("last_seen_uid", { mode: "number" })
      .notNull()
      .default(0),

    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .onUpdateNow(),
  },
  (table) => [
    uniqueIndex("folders_account_path_uq").on(table.accountId, table.path),
  ],
);

export const messages = mysqlTable(
  "messages",
  {
    id: int("id").autoincrement().primaryKey(),
    accountId: int("account_id")
      .notNull()
      .references(() => accounts.id, { onDelete: "cascade" }),
    folderId: int("folder_id")
      .notNull()
      .references(() => folders.id, { onDelete: "cascade" }),

    // IMAP UID (unique within a folder, monotonically increasing).
    uid: bigint("uid", { mode: "number" }).notNull(),

    fromAddress: varchar("from_address", { length: 320 }).notNull(),
    fromName: varchar("from_name", { length: 191 }),
    subject: text("subject"),
    messageDate: datetime("message_date"),

    // e.g. ["\\Seen", "\\Flagged"] — headers-level IMAP flags only.
    flags: json("flags").$type<string[]>(),

    // Short preview text — no full body/attachment content is cached here.
    // Bodies/attachments are fetched live from IMAP by agent 2's endpoints.
    snippet: text("snippet"),
    hasAttachments: boolean("has_attachments").notNull().default(false),

    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .onUpdateNow(),
  },
  (table) => [
    uniqueIndex("messages_folder_uid_uq").on(table.folderId, table.uid),
  ],
);

export const accountsRelations = relations(accounts, ({ many }) => ({
  folders: many(folders),
  messages: many(messages),
}));

export const foldersRelations = relations(folders, ({ one, many }) => ({
  account: one(accounts, {
    fields: [folders.accountId],
    references: [accounts.id],
  }),
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  account: one(accounts, {
    fields: [messages.accountId],
    references: [accounts.id],
  }),
  folder: one(folders, {
    fields: [messages.folderId],
    references: [folders.id],
  }),
}));

export type Account = typeof accounts.$inferSelect;
export type NewAccount = typeof accounts.$inferInsert;
export type Folder = typeof folders.$inferSelect;
export type NewFolder = typeof folders.$inferInsert;
export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;
