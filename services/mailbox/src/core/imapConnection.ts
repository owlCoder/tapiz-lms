import { ImapFlow } from "imapflow";
import nodemailer, { type Transporter } from "nodemailer";
import type { Account } from "../db/schema";
import { getDecryptedCredentials } from "../services/accountsService";
import { getCredKey } from "./credKey";

/**
 * Small, user-safe error taxonomy — never leak raw provider error text.
 * Extends the enum introduced by `connectionTestService.ts` with cases
 * needed by folders/sync/body/send/flags/delete.
 */
export type MailboxErrorReason =
  | "AUTH_FAILED"
  | "CONNECTION_FAILED"
  | "TIMEOUT"
  | "NOT_FOUND";

export class MailboxError extends Error {
  constructor(public reason: MailboxErrorReason, message?: string) {
    super(message ?? reason);
    this.name = "MailboxError";
  }
}

const CONNECT_TIMEOUT_MS = 10_000;

/** Same classification heuristic as `connectionTestService.ts`'s `classifyError`. */
export function classifyImapError(
  err: unknown,
): Exclude<MailboxErrorReason, "NOT_FOUND"> {
  const message = err instanceof Error ? err.message.toLowerCase() : "";
  const code = (err as { code?: string } | undefined)?.code;

  if (
    message.includes("timeout") ||
    message.includes("timed out") ||
    code === "ETIMEDOUT"
  ) {
    return "TIMEOUT";
  }
  if (
    message.includes("auth") ||
    message.includes("credential") ||
    message.includes("login") ||
    message.includes("password") ||
    code === "EAUTH"
  ) {
    return "AUTH_FAILED";
  }
  return "CONNECTION_FAILED";
}

/**
 * Opens a logged-in ImapFlow client for the given account, using its
 * decrypted stored credentials. Caller owns the client's lifecycle and MUST
 * close it (logout/close) in a `finally` block — this helper does not manage
 * connection teardown, since callers need the connection open across
 * multiple awaited operations (mailboxOpen, fetch, etc).
 */
export async function openImapConnection(account: Account): Promise<ImapFlow> {
  const creds = await getDecryptedCredentials(account, getCredKey());

  const client = new ImapFlow({
    host: account.imapHost,
    port: account.imapPort,
    secure: account.imapSecurity === "SSL_TLS",
    auth: {
      user: account.username,
      pass: creds.imapPassword,
    },
    logger: false,
    connectionTimeout: CONNECT_TIMEOUT_MS,
    greetingTimeout: CONNECT_TIMEOUT_MS,
  });

  await client.connect();
  return client;
}

/**
 * Finds a folder by IMAP special-use flag (RFC 6154 SPECIAL-USE) or, failing
 * that, by common name — used for both Trash (delete) and Sent (append copy
 * of a sent message). Providers exposing neither leave this undefined; the
 * caller decides the fallback.
 */
export async function findSpecialFolder(
  client: ImapFlow,
  specialUse: "\\Trash" | "\\Sent",
  names: string[],
  excludePath?: string,
): Promise<string | undefined> {
  const listed = await client.list();
  const bySpecialUse = listed.find((m) => m.specialUse === specialUse);
  if (bySpecialUse) return bySpecialUse.path;

  const byName = listed.find((m) => names.includes(m.name.toLowerCase()));
  if (byName && byName.path !== excludePath) return byName.path;

  return undefined;
}

/** Always safe to call — swallows errors from an already-broken connection. */
export async function closeImapConnection(client: ImapFlow): Promise<void> {
  try {
    await client.logout();
  } catch {
    try {
      client.close();
    } catch {
      // connection already gone — nothing more to do
    }
  }
}

/**
 * Builds a nodemailer transport for the given account, using its decrypted
 * stored SMTP credentials (falling back to the IMAP password when no
 * separate SMTP password was stored, matching `connectionTestService.ts`).
 * Caller must call `.close()` when done.
 */
export async function openSmtpTransport(
  account: Account,
): Promise<Transporter> {
  const creds = await getDecryptedCredentials(account, getCredKey());

  return nodemailer.createTransport({
    host: account.smtpHost,
    port: account.smtpPort,
    secure: account.smtpSecurity === "SSL_TLS",
    requireTLS: account.smtpSecurity === "STARTTLS",
    connectionTimeout: CONNECT_TIMEOUT_MS,
    greetingTimeout: CONNECT_TIMEOUT_MS,
    auth: {
      user: account.username,
      pass: creds.smtpPassword ?? creds.imapPassword,
    },
  });
}
