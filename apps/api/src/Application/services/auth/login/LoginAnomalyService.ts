import type { ILogger } from "../../../../Domain/ports/ILogger";
import type { UserRole } from "../../../../Domain/types";
import type { LoginContext, LoginEvent } from "../../../../Domain/models/LoginEvent";
import type {
  ILoginEventRepository, KnownLoginFingerprint,
} from "../../../../Domain/repositories/auth/ILoginEventRepository";
import type {
  ILoginAnomalyService, RecordLoginInput,
} from "../../../../Domain/services/auth/login/ILoginAnomalyService";
import type { NewSignInMailClient } from "./NewSignInMailClient";

/**
 * How far back a sign-in counts as "familiar". Long enough that a laptop used only during exam
 * periods is still recognised, short enough that a device someone stopped using a year ago does not
 * stay trusted forever.
 */
const FAMILIAR_WINDOW_DAYS = 90;

/**
 * Cap on distinct fingerprints pulled on the login path. An account that legitimately exceeds this
 * is one that signs in from everywhere, where the alert has no signal value anyway.
 */
const FINGERPRINT_LIMIT = 40;

/** How many recent sign-ins the account UI shows. */
const RECENT_LIST_LIMIT = 20;

/**
 * A brand-new account has no history, so its *first* sign-in would otherwise always look new and
 * every new user would be greeted with a security warning about their own first login. Below this
 * many prior sign-ins we record but stay silent.
 */
const NEW_ACCOUNT_GRACE = 1;

const ROLE_LABELS: Record<string, string> = {
  student: "Student",
  assistant: "Asistent",
  faculty_manager: "Zaduženo lice fakulteta",
  super_admin: "Administrator",
};

const METHOD_LABELS: Record<string, string> = {
  password: "Lozinka",
  passkey: "Pristupni ključ",
  qr: "QR kod",
  two_factor: "Lozinka i dvofaktorska potvrda",
  refresh: "Obnova sesije",
};

/**
 * Login-anomaly detection (#159).
 *
 * Two things worth knowing before changing this:
 *
 * **It never blocks.** A sign-in that reaches here has already succeeded, and nothing this service
 * does can reverse it. Detection and notification only — no lockouts, no throttling. That is both
 * the project rule against rate limiting and the right call regardless: on university WiFi hundreds
 * of students share one public address, so an IP-based decision would be wrong far more often than
 * right.
 *
 * **A missed alert is better than a false one.** Every ambiguous case resolves to silence: unknown
 * device, no history, mail service disabled. An alert that fires on ordinary use trains people to
 * ignore the one that matters, and the failure mode of over-alerting here is worse than the failure
 * mode of under-alerting, because the email's only job is to be surprising.
 */
export class LoginAnomalyService implements ILoginAnomalyService {
  constructor(
    private readonly repo: ILoginEventRepository,
    private readonly mail: NewSignInMailClient,
    private readonly logger: ILogger,
  ) {}

  async recordLogin(input: RecordLoginInput): Promise<void> {
    try {
      await this.record(input);
    } catch (err) {
      // The sign-in already succeeded. Losing its record is a gap in an audit trail, not a reason
      // to fail the request the user is waiting on.
      this.logger.error("[LoginAnomalyService] neuspešno beleženje prijave", {
        userId: input.userId,
        role: input.role,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  private async record({ userId, role, email, context }: RecordLoginInput): Promise<void> {
    const since = new Date(Date.now() - FAMILIAR_WINDOW_DAYS * 24 * 60 * 60 * 1000);
    const known = await this.repo.findRecentFingerprints(userId, role, since, FINGERPRINT_LIMIT);

    const isNewDevice = known.length >= NEW_ACCOUNT_GRACE && !isFamiliar(known, context);

    const event = await this.repo.create({
      userId, role,
      ipPrefix: context.ipPrefix,
      device: context.device,
      method: context.method,
      isNewDevice,
    });

    if (!isNewDevice) return;
    await this.notify(event, email, role, context);
  }

  private async notify(
    event: LoginEvent, email: string, role: UserRole, context: LoginContext,
  ): Promise<void> {
    if (!this.mail.isEnabled()) return;
    try {
      await this.mail.sendNewSignIn({
        to: email,
        roleLabel: ROLE_LABELS[role] ?? role,
        signedInAt: event.createdAt.toISOString(),
        device: context.device,
        // No geo-IP lookup exists in this codebase, and adding one would mean a third-party call on
        // the login path. The truncated prefix is shown instead of inventing a city name.
        location: context.ipPrefix,
        method: METHOD_LABELS[context.method] ?? context.method,
      });
      // Marked only after a successful send, so a failure leaves the row un-notified and visibly so.
      await this.repo.markNotified(event.id, new Date());
    } catch (err) {
      this.logger.error("[LoginAnomalyService] slanje obaveštenja o novoj prijavi nije uspelo", {
        eventId: event.id,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  async getRecentForUser(userId: number, role: UserRole): Promise<LoginEvent[]> {
    return this.repo.findRecentForUser(userId, role, RECENT_LIST_LIMIT);
  }

  async purgeOlderThan(cutoff: Date): Promise<number> {
    return this.repo.deleteOlderThan(cutoff);
  }
}

/**
 * A sign-in is familiar when a prior one matched on *either* network or device.
 *
 * Requiring both would flag the ordinary cases this is meant to stay quiet about: the same laptop
 * moving from campus to home, or a phone switching between WiFi and mobile data. Requiring either
 * means a stolen session from a familiar network stays silent, which is the deliberate trade — the
 * alert exists for "someone else, somewhere else", and the alternative is an alert nobody reads.
 *
 * A null on either side never matches. An absent header is not evidence of familiarity, and
 * treating two unknowns as equal would make every sign-in behind a stripped-header proxy familiar.
 */
function isFamiliar(known: KnownLoginFingerprint[], context: LoginContext): boolean {
  return known.some((k) =>
    (context.ipPrefix !== null && k.ipPrefix === context.ipPrefix)
    || (context.device !== null && k.device === context.device),
  );
}
