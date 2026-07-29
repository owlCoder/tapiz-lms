import type { Result } from "../../../../shared/result";
import type { UserRole } from "../../../types";
import type { WebauthnCredentialSummary } from "../../../models/WebauthnCredential";
import type { LoginResult } from "../../../dto/auth/LoginResult";

/**
 * Mostly opaque: the browser consumes these options directly and their full shape is owned by the
 * WebAuthn spec. `challenge` is named explicitly because the response contract requires it, so a
 * handler cannot accidentally return options with no challenge in them.
 */
export type PublicKeyOptionsJSON = { challenge: string } & Record<string, unknown>;

export interface WebauthnIdentity {
  id: number;
  role: UserRole;
  email: string;
  displayName: string;
}

export interface IWebauthnService {
  listCredentials(userId: number, role: UserRole): Promise<Result<WebauthnCredentialSummary[]>>;

  beginRegistration(identity: WebauthnIdentity): Promise<Result<PublicKeyOptionsJSON>>;

  finishRegistration(
    identity: WebauthnIdentity,
    response: unknown,
    label: string,
  ): Promise<Result<WebauthnCredentialSummary>>;

  /**
   * No email or user handle: this is a discoverable-credential ("usernameless") flow, so the
   * account is resolved from the credential the authenticator returns.
   */
  beginAuthentication(): Promise<Result<PublicKeyOptionsJSON>>;

  finishAuthentication(response: unknown): Promise<Result<LoginResult>>;

  deleteCredential(id: number, userId: number, role: UserRole): Promise<Result<void>>;
}
