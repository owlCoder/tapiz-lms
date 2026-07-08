export type MailSecurity = "SSL_TLS" | "STARTTLS" | "NONE";

export interface ProviderPreset {
  id: string;
  label: string;
  imapHost: string | null;
  imapPort: number | null;
  imapSecurity: MailSecurity | null;
  smtpHost: string | null;
  smtpPort: number | null;
  smtpSecurity: MailSecurity | null;
  notes?: string;
}

/**
 * Plain config, not a DB table — this list is small and static enough that a
 * table would be over-engineering. The UI (agent 3) uses this to prefill the
 * "add account" form; `custom` signals a blank form.
 */
export const PROVIDER_PRESETS: ProviderPreset[] = [
  {
    id: "uns",
    label: "University of Novi Sad (uns.ac.rs)",
    imapHost: "imap.uns.ac.rs",
    imapPort: 993,
    imapSecurity: "SSL_TLS",
    smtpHost: "smtp.uns.ac.rs",
    smtpPort: 587,
    smtpSecurity: "STARTTLS",
  },
  {
    id: "gmail",
    label: "Gmail",
    imapHost: "imap.gmail.com",
    imapPort: 993,
    imapSecurity: "SSL_TLS",
    smtpHost: "smtp.gmail.com",
    smtpPort: 465,
    smtpSecurity: "SSL_TLS",
    notes:
      "Gmail no longer accepts a plain account password for third-party IMAP/SMTP — the user must generate an App Password (requires 2-Step Verification enabled).",
  },
  {
    id: "outlook",
    label: "Outlook / Office 365",
    imapHost: "outlook.office365.com",
    imapPort: 993,
    imapSecurity: "SSL_TLS",
    smtpHost: "smtp.office365.com",
    smtpPort: 587,
    smtpSecurity: "STARTTLS",
    notes:
      "Microsoft is phasing out basic auth for many tenants — modern-auth-only tenants require an app password or will reject basic IMAP/SMTP login entirely.",
  },
  {
    id: "custom",
    label: "Custom",
    imapHost: null,
    imapPort: null,
    imapSecurity: null,
    smtpHost: null,
    smtpPort: null,
    smtpSecurity: null,
    notes: "No prefilled host — shows a blank form for manual entry.",
  },
];
