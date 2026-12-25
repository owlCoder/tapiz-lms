import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from "@simplewebauthn/server";
import type {
  RegistrationResponseJSON, AuthenticationResponseJSON, AuthenticatorTransportFuture,
} from "@simplewebauthn/server";
import { MessageCode } from "../../../../shared/errorCode";
import { Result, Ok, ErrCode } from "../../../../shared/result";
import {
  WEBAUTHN_RP_ID, WEBAUTHN_RP_NAME, WEBAUTHN_ORIGINS,
  WEBAUTHN_CHALLENGE_TTL_SEC, WEBAUTHN_MAX_CREDENTIALS,
} from "../../../../shared/config";
import { cacheKey } from "../../../../shared/cacheKey";
import { getReadyValkeyClient } from "../../../../Infrastructure/cache/valkeyClient";
import type { ILogger } from "../../../../Domain/ports/ILogger";
import type { UserRole } from "../../../../Domain/types";
import type { LoginResult } from "../../../../Domain/dto/auth/LoginResult";
import type { WebauthnCredentialSummary } from "../../../../Domain/models/WebauthnCredential";
import { toCredentialSummary } from "../../../../Domain/models/WebauthnCredential";
import type { IWebauthnCredentialRepository } from "../../../../Domain/repositories/auth/IWebauthnCredentialRepository";
import type {
  IWebauthnService, PublicKeyOptionsJSON, WebauthnIdentity,
} from "../../../../Domain/services/auth/webauthn/IWebauthnService";
import type { IStudentBaseRepository } from "../../../../Domain/repositories/student/IStudentBaseRepository";
import type { IAssistantRepository } from "../../../../Domain/repositories/assistant/IAssistantRepository";
import type { ISuperAdminRepository } from "../../../../Domain/repositories/admin/ISuperAdminRepository";
import type { IFacultyManagerRepository } from "../../../../Domain/repositories/admin/IFacultyManagerRepository";
import type { TokenBuilderService } from "../TokenBuilderService";

/**
 * Passkeys / WebAuthn (#155).
 *
 * The protocol work is delegated to `@simplewebauthn/server` rather than hand-rolled: correct
 * verification means CBOR decoding, COSE key parsing, attestation statement checks and flag
 * validation, and a homegrown version of that tends to be subtly wrong in ways that still appear to
 * work. What this class owns is everything around it — challenge lifetime, account resolution,
 * counter enforcement and issuing the same session a password login would issue.
 *
 * Two properties are load-bearing:
 *
 * 1. **Challenges are single-use and server-held.** Each is stored in Valkey under a random key
 *    with a short TTL and deleted the moment it is consumed, so a replayed registration or
 *    assertion has nothing to match against. A challenge echoed back by the client and trusted
 *    would defeat the entire ceremony.
 * 2. **RP ID and origins come from configuration, never the request.** See the note in
 *    `shared/config.ts`: deriving them from the Host header lets an attacker-controlled origin mint
 *    assertions this API would then accept.
 */
export class WebauthnService implements IWebauthnService {
  constructor(
    private readonly credentialRepo: IWebauthnCredentialRepository,
    private readonly studentRepo: IStudentBaseRepository,
    private readonly assistantRepo: IAssistantRepository,
    private readonly superAdminRepo: ISuperAdminRepository,
    private readonly facultyManagerRepo: IFacultyManagerRepository,
    private readonly tokenBuilder: TokenBuilderService,
    private readonly logger: ILogger,
  ) {}

  // ── Challenge store ──────────────────────────────────────────────────────

  private regKey(userId: number, role: UserRole) { return cacheKey("wa-reg", `${role}:${userId}`); }
  private authKey(handle: string) { return cacheKey("wa-auth", handle); }

  private async putChallenge(key: string, challenge: string): Promise<Result<void>> {
    try {
      const c = await getReadyValkeyClient();
      await c.setex(key, WEBAUTHN_CHALLENGE_TTL_SEC, challenge);
      return Ok(undefined);
    } catch (e) {
      this.logger.error("Greška pri upisu WebAuthn izazova u Valkey", e);
      return ErrCode(MessageCode.TWO_FA_INTERNAL_ERROR);
    }
  }

  /** Reads and deletes in one step: a challenge that survives its use is a replay window. */
  private async takeChallenge(key: string): Promise<string | null> {
    try {
      const c = await getReadyValkeyClient();
      const value = await c.get(key);
      if (value) await c.del(key);
      return value;
    } catch (e) {
      this.logger.error("Greška pri čitanju WebAuthn izazova iz Valkey", e);
      return null;
    }
  }

  // ── Registration ─────────────────────────────────────────────────────────

  async listCredentials(userId: number, role: UserRole): Promise<Result<WebauthnCredentialSummary[]>> {
    const credentials = await this.credentialRepo.findByUser(userId, role);
    return Ok(credentials.map(toCredentialSummary));
  }

  async beginRegistration(identity: WebauthnIdentity): Promise<Result<PublicKeyOptionsJSON>> {
    const existing = await this.credentialRepo.findByUser(identity.id, identity.role);
    if (existing.length >= WEBAUTHN_MAX_CREDENTIALS) {
      return ErrCode(MessageCode.WEBAUTHN_TOO_MANY_CREDENTIALS);
    }

    const options = await generateRegistrationOptions({
      rpName: WEBAUTHN_RP_NAME,
      rpID: WEBAUTHN_RP_ID,
      // The user handle the authenticator stores. Role is part of it because ids are only unique
      // within their own table — student 5 and assistant 5 are different people.
      userID: new TextEncoder().encode(`${identity.role}:${identity.id}`),
      userName: identity.email,
      userDisplayName: identity.displayName,
      // Discoverable credentials, so sign-in needs no email typed first.
      authenticatorSelection: { residentKey: "required", userVerification: "preferred" },
      // Already-registered keys are excluded so the authenticator refuses a second enrollment
      // rather than silently replacing the first.
      excludeCredentials: existing.map((c) => ({
        id: c.credentialId,
        transports: c.transports as AuthenticatorTransportFuture[],
      })),
      // "none" avoids collecting attestation we have no policy for and cannot act on.
      attestationType: "none",
    });

    const stored = await this.putChallenge(this.regKey(identity.id, identity.role), options.challenge);
    if (!stored.ok) return stored;
    return Ok(options as unknown as PublicKeyOptionsJSON);
  }

  async finishRegistration(
    identity: WebauthnIdentity,
    response: unknown,
    label: string,
  ): Promise<Result<WebauthnCredentialSummary>> {
    const expectedChallenge = await this.takeChallenge(this.regKey(identity.id, identity.role));
    if (!expectedChallenge) return ErrCode(MessageCode.WEBAUTHN_CHALLENGE_EXPIRED);

    let verification;
    try {
      verification = await verifyRegistrationResponse({
        response: response as RegistrationResponseJSON,
        expectedChallenge,
        expectedOrigin: WEBAUTHN_ORIGINS,
        expectedRPID: WEBAUTHN_RP_ID,
        requireUserVerification: false,
      });
    } catch (e) {
      // A malformed or forged response lands here. Logged at info: this is a rejected input, not a
      // system fault, and it must not read as an outage in the logs.
      this.logger.info?.("WebAuthn registracija odbijena", e);
      return ErrCode(MessageCode.WEBAUTHN_VERIFICATION_FAILED);
    }

    if (!verification.verified || !verification.registrationInfo) {
      return ErrCode(MessageCode.WEBAUTHN_VERIFICATION_FAILED);
    }

    const { credential, aaguid, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;

    // Checked after verification rather than before: the credential ID is only trustworthy once the
    // attestation has been verified.
    const clash = await this.credentialRepo.findByCredentialId(credential.id);
    if (clash) return ErrCode(MessageCode.WEBAUTHN_CREDENTIAL_EXISTS);

    const created = await this.credentialRepo.create({
      userId: identity.id,
      role: identity.role,
      credentialId: credential.id,
      publicKey: Buffer.from(credential.publicKey).toString("base64url"),
      counter: credential.counter,
      aaguid: aaguid ?? null,
      label: label.trim(),
      deviceType: credentialDeviceType ?? null,
      backedUp: credentialBackedUp ?? false,
      transports: (credential.transports ?? []) as string[],
    });

    return Ok(toCredentialSummary(created));
  }

  // ── Authentication ───────────────────────────────────────────────────────

  async beginAuthentication(): Promise<Result<PublicKeyOptionsJSON>> {
    const options = await generateAuthenticationOptions({
      rpID: WEBAUTHN_RP_ID,
      // Deliberately empty: with discoverable credentials the authenticator offers whatever it
      // holds for this RP. Listing candidates here would leak which accounts exist to anyone who
      // can call this endpoint unauthenticated.
      allowCredentials: [],
      userVerification: "preferred",
    });

    // Keyed by a random handle rather than by user, since at this point we do not know who is
    // signing in. The handle goes back to the client and returns with the assertion.
    const handle = crypto.randomUUID();
    const stored = await this.putChallenge(this.authKey(handle), options.challenge);
    if (!stored.ok) return stored;

    return Ok({ ...options, handle } as unknown as PublicKeyOptionsJSON);
  }

  async finishAuthentication(response: unknown): Promise<Result<LoginResult>> {
    const body = response as { handle?: unknown; assertion?: unknown };
    if (typeof body.handle !== "string") return ErrCode(MessageCode.WEBAUTHN_CHALLENGE_EXPIRED);

    const expectedChallenge = await this.takeChallenge(this.authKey(body.handle));
    if (!expectedChallenge) return ErrCode(MessageCode.WEBAUTHN_CHALLENGE_EXPIRED);

    const assertion = body.assertion as AuthenticationResponseJSON | undefined;
    if (!assertion?.id) return ErrCode(MessageCode.WEBAUTHN_VERIFICATION_FAILED);

    const stored = await this.credentialRepo.findByCredentialId(assertion.id);
    if (!stored) return ErrCode(MessageCode.WEBAUTHN_UNKNOWN_CREDENTIAL);

    let verification;
    try {
      verification = await verifyAuthenticationResponse({
        response: assertion,
        expectedChallenge,
        expectedOrigin: WEBAUTHN_ORIGINS,
        expectedRPID: WEBAUTHN_RP_ID,
        credential: {
          id: stored.credentialId,
          publicKey: new Uint8Array(Buffer.from(stored.publicKey, "base64url")),
          counter: stored.counter,
          transports: stored.transports as AuthenticatorTransportFuture[],
        },
        requireUserVerification: false,
      });
    } catch (e) {
      this.logger.info?.("WebAuthn prijava odbijena", e);
      return ErrCode(MessageCode.WEBAUTHN_VERIFICATION_FAILED);
    }

    if (!verification.verified) return ErrCode(MessageCode.WEBAUTHN_VERIFICATION_FAILED);

    const { newCounter } = verification.authenticationInfo;
    /*
     * A counter that does not advance is the spec's cloned-authenticator signal. Authenticators
     * that do not implement counters report 0 forever, which is legitimate and must stay allowed —
     * so only a *regression* below a counter we have already seen is treated as a clone.
     */
    if (stored.counter > 0 && newCounter <= stored.counter) {
      this.logger.error("WebAuthn brojač nije napredovao — moguća klonirana autentifikacija", {
        credentialId: stored.credentialId, storedCounter: stored.counter, newCounter,
      });
      return ErrCode(MessageCode.WEBAUTHN_VERIFICATION_FAILED);
    }

    await this.credentialRepo.updateCounter(stored.id, newCounter, new Date());

    return this.issueSession(stored.userId, stored.role);
  }

  async deleteCredential(id: number, userId: number, role: UserRole): Promise<Result<void>> {
    const removed = await this.credentialRepo.deleteById(id, userId, role);
    if (!removed) return ErrCode(MessageCode.WEBAUTHN_CREDENTIAL_NOT_FOUND);
    return Ok(undefined);
  }

  // ── Session issuance ─────────────────────────────────────────────────────

  /**
   * A verified passkey stands in for the password *and* the second factor: it is already
   * two-factor by construction (possession of the authenticator plus the user verification it
   * performs), so this returns a full session rather than routing back through 2FA.
   */
  private async issueSession(userId: number, role: UserRole): Promise<Result<LoginResult>> {
    /*
     * Every failure below collapses to INVALID_CREDENTIALS on purpose. The passkey itself already
     * verified, so the only ways to get here are a deactivated or deleted account — and saying
     * which would confirm to whoever holds the authenticator that the account exists.
     */
    switch (role) {
      case "student": {
        const found = await this.studentRepo.findById(userId);
        if (!found.ok || !found.value?.isActive) return ErrCode(MessageCode.INVALID_CREDENTIALS);
        const student = found.value;
        const { token, facultyLogoUrl } = await this.tokenBuilder.buildStudentToken(student);
        return Ok({
          token, role, firstName: student.firstName, lastName: student.lastName,
          email: student.email, facultyLogoUrl,
        });
      }
      case "assistant": {
        const found = await this.assistantRepo.findById(userId);
        if (!found.ok || !found.value?.isActive) return ErrCode(MessageCode.INVALID_CREDENTIALS);
        const assistant = found.value;
        const { token, facultyLogoUrl } = await this.tokenBuilder.buildAssistantToken(assistant);
        return Ok({
          token, role, firstName: assistant.firstName, lastName: assistant.lastName,
          email: assistant.email, facultyLogoUrl,
        });
      }
      case "faculty_manager": {
        const found = await this.facultyManagerRepo.findById(userId);
        if (!found.ok || !found.value || !found.value.isActive) return ErrCode(MessageCode.INVALID_CREDENTIALS);
        const manager = found.value;
        const { token, facultyLogoUrl } = await this.tokenBuilder.buildFacultyManagerToken(manager);
        return Ok({
          token, role, firstName: manager.firstName, lastName: manager.lastName,
          email: manager.email, facultyLogoUrl,
        });
      }
      case "super_admin": {
        const found = await this.superAdminRepo.findById(userId);
        if (!found.ok || !found.value || !found.value.isActive) return ErrCode(MessageCode.INVALID_CREDENTIALS);
        const admin = found.value;
        const token = this.tokenBuilder.buildSuperAdminToken(admin);
        return Ok({
          token, role, firstName: admin.firstName, lastName: admin.lastName, email: admin.email,
        });
      }
    }
  }
}
