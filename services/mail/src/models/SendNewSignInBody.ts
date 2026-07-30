import type { EmailLocale } from "../core/emailLayout";

/**
 * A sign-in that did not match anything in the account's own recent history (#159).
 *
 * Every field except `to` is a best-effort hint, because the underlying data is: an IP can be a
 * university NAT gateway shared by hundreds of students, and a user agent is self-reported. The
 * template is written so that a missing field degrades to "we don't know" rather than an empty row.
 */
export interface SendNewSignInBody {
  to: string;
  /** Localized display name of the role that signed in, e.g. "Student". */
  roleLabel: string;
  /** ISO-8601 timestamp of the sign-in. */
  signedInAt: string;
  /** Coarse device/browser description derived from the user agent, never the raw string. */
  device?: string | null;
  /** Approximate location, when it could be resolved at all. */
  location?: string | null;
  /** How the session was started: password, passkey, QR. */
  method?: string | null;
  appName?: string;
  /**
   * Recipient's language. Optional and additive: omitting it renders the mail in `sr`, so callers
   * that predate this field keep working unchanged. An unrecognised value falls back the same way.
   */
  locale?: EmailLocale;
}
