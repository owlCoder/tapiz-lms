import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";

let _transporter: Transporter | null = null;

export function getTransporter(): Transporter {
  if (!_transporter) {
    _transporter = nodemailer.createTransport({
      host:   process.env.SMTP_HOST ?? "smtp.uns.ac.rs",
      port:   parseInt(process.env.SMTP_PORT ?? "587", 10),
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      tls: {
        rejectUnauthorized: false,
      },
    });
  }
  return _transporter;
}

// Read at call time so Vercel env vars are guaranteed to be injected.
export function getSmtpFrom(): string {
  return process.env.SMTP_FROM ?? process.env.SMTP_USER ?? "noreply@stative.nl";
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
