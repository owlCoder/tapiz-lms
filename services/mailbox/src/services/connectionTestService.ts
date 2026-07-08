import { ImapFlow } from "imapflow";
import nodemailer from "nodemailer";
import type { MailSecurity } from "../core/providerPresets";

/** Small, user-safe error taxonomy — never leak raw provider error text. */
export type ConnectionErrorReason = "AUTH_FAILED" | "CONNECTION_FAILED" | "TIMEOUT";

export interface TestConnectionResult {
  imapOk: boolean;
  smtpOk: boolean;
  error?: ConnectionErrorReason;
}

export interface ConnectionParams {
  imapHost: string;
  imapPort: number;
  imapSecurity: MailSecurity;
  smtpHost: string;
  smtpPort: number;
  smtpSecurity: MailSecurity;
  username: string;
  imapPassword: string;
  smtpPassword?: string;
}

const CONNECT_TIMEOUT_MS = 10_000;

function classifyError(err: unknown): ConnectionErrorReason {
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

async function testImap(params: ConnectionParams): Promise<void> {
  const client = new ImapFlow({
    host: params.imapHost,
    port: params.imapPort,
    secure: params.imapSecurity === "SSL_TLS",
    auth: {
      user: params.username,
      pass: params.imapPassword,
    },
    logger: false,
    connectionTimeout: CONNECT_TIMEOUT_MS,
    greetingTimeout: CONNECT_TIMEOUT_MS,
  });

  try {
    await client.connect();
  } finally {
    // Always close, even if connect() throws partway — don't leave sockets open.
    try {
      await client.logout();
    } catch {
      client.close();
    }
  }
}

async function testSmtp(params: ConnectionParams): Promise<void> {
  const transporter = nodemailer.createTransport({
    host: params.smtpHost,
    port: params.smtpPort,
    secure: params.smtpSecurity === "SSL_TLS",
    requireTLS: params.smtpSecurity === "STARTTLS",
    connectionTimeout: CONNECT_TIMEOUT_MS,
    greetingTimeout: CONNECT_TIMEOUT_MS,
    auth: {
      user: params.username,
      pass: params.smtpPassword ?? params.imapPassword,
    },
  });

  try {
    await transporter.verify();
  } finally {
    transporter.close();
  }
}

/**
 * Attempts an IMAP connect+login and an SMTP verify(), independently —
 * one failing doesn't short-circuit the other, since the caller wants to
 * know the status of both channels. Only the *first* error reason found is
 * surfaced (IMAP checked first) to keep the response shape simple.
 */
export async function testConnection(
  params: ConnectionParams,
): Promise<TestConnectionResult> {
  let imapOk = false;
  let smtpOk = false;
  let error: ConnectionErrorReason | undefined;

  try {
    await testImap(params);
    imapOk = true;
  } catch (err) {
    error = classifyError(err);
  }

  try {
    await testSmtp(params);
    smtpOk = true;
  } catch (err) {
    if (!error) error = classifyError(err);
  }

  return { imapOk, smtpOk, error: imapOk && smtpOk ? undefined : error };
}
