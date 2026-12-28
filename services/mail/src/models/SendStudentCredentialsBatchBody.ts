import type { EmailLocale } from "../core/emailLayout";

export interface StudentCredentialsRecipient {
  to: string;
  firstName: string;
  /**
   * Legacy key. The caller (`tapiz-lms/apps/api`) stopped generating temporary passwords for
   * roster imports and now puts the one-time set-password URL in this field, deliberately reusing
   * the old name so the mail service kept working without a coordinated deploy.
   *
   * Removal order (do not skip a step, each one must ship before the next):
   *   1. mail accepts both keys  <- we are here
   *   2. API starts sending `setPasswordLink`
   *   3. `temporaryPassword` is dropped from this model, the route and the template
   *
   * Until step 2 has shipped, every send arrives under this key: removing it breaks all of them.
   */
  temporaryPassword?: string;
  /** One-time set-password URL. Preferred over `temporaryPassword` once the API sends it. */
  setPasswordLink?: string;
  /**
   * This student's language. Overrides the batch-level `locale`.
   *
   * Per recipient because one roster import covers a whole cohort, and language is a property of
   * the student, not of the import.
   */
  locale?: EmailLocale;
}

export interface SendStudentCredentialsBatchBody {
  recipients: StudentCredentialsRecipient[];
  loginUrl: string;
  facultyName?: string | null;
  appName?: string;
  logoUrl?: string | null;
  /**
   * Default language for recipients that do not carry their own `locale`. Optional and additive:
   * omitting it renders in `sr`, so callers that predate this field keep working unchanged.
   */
  locale?: EmailLocale;
}
