import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";

let _transporter: Transporter | null = null;

export function getTransporter(): Transporter {
  if (!_transporter) {
    const host = process.env.SMTP_HOST ?? "smtp.uns.ac.rs";
    const port = parseInt(process.env.SMTP_PORT ?? "587", 10);
    // Infomaniak has a certificate that validates, so it is always checked there. Other servers
    // opt in with SMTP_TLS_VERIFY=true.
    const strict = /(^|\.)infomaniak\.(com|ch)$/i.test(host) || process.env.SMTP_TLS_VERIFY === "true";

    _transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465, // 465 speaks TLS from the start; 587 upgrades with STARTTLS
      requireTLS: strict,   // never send the password if the upgrade is not offered
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      tls: {
        rejectUnauthorized: strict,
      },
    });
  }
  return _transporter;
}

// Read at call time so Vercel env vars are guaranteed to be injected.
// Always the bare address: callers add their own display name, and nodemailer refuses a sender
// such as `"Name" <Name <a@b.c>>`, which is what a "Name <a@b.c>" value in SMTP_FROM would produce.
export function getSmtpFrom(): string {
  const configured = process.env.SMTP_FROM?.trim() || process.env.SMTP_USER?.trim() || "noreply@stative.nl";
  const inBrackets = /<([^<>]*)>/.exec(configured)?.[1];
  return (inBrackets ?? configured).replace(/["']/g, "").trim();
}

export async function verifySmtp(
  timeoutMs = 2_000,
  verify: () => Promise<unknown> = () => getTransporter().verify(),
): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      verify(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("smtp_verify_timeout")), timeoutMs);
      }),
    ]);
    return true;
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
