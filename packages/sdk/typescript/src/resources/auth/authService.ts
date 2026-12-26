import { LoginResult } from "../../models/auth/LoginResult";
import { RegisterDto } from "../../models/auth/RegisterDto";
import apiClient from "../../client/apiClient";
import { authApi } from "../../client/authApi";
import { institutionsApi } from "../../client/institutionsApi";
import { getStoredRefreshToken, storeRefreshToken } from "../../client/tokenRefresh";
import type {
  WebauthnLoginFinishRequest, WebauthnRegisterFinishRequest,
} from "../../generated";

export interface TwoFAStatus {
  enabled: boolean;
  method: "email" | "totp";
}

/**
 * How often a user wants their emailed digest (#71). `"off"` is a real value, not an absent one —
 * it is how a user opts out while keeping the rest of their preferences.
 */
export type DigestCadence = "off" | "daily" | "weekly";

/** The selectable cadences, in the order a preference control should offer them. */
export const DIGEST_CADENCES: readonly DigestCadence[] = ["off", "daily", "weekly"];

/** A registered passkey as shown to its owner. Carries no verification material. */
export interface PasskeyDto {
  id: number;
  label: string;
  deviceType: string | null;
  backedUp: boolean;
  createdAt: string;
  lastUsedAt: string | null;
}

/** WebAuthn ceremony options, consumed directly by the browser. */
export type PublicKeyOptions = { challenge: string } & Record<string, unknown>;

/** One recorded sign-in, as its owner sees it. `ipPrefix` is a truncated network, not an address. */
export interface SignInEventDto {
  id: number;
  ipPrefix: string | null;
  device: string | null;
  method: string;
  isNewDevice: boolean;
  createdAt: string;
}

/** A safe, opaque session-family identifier. Token values, JTIs, and hashes are never exposed. */
export interface ActiveSessionDto {
  id: string;
  clientName: string | null;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export interface TotpSetupResult {
  otpauthUrl: string;
  secret: string;
  recoveryCodes: string[];
}

/**
 * Contract-covered methods (`auth`/`institution` RouteContract pilot) delegate to the generated
 * `AuthApi`/`InstitutionsApi` clients (`client/<name>Api.ts`) instead of raw `apiClient.*` —
 * this is what actually proves the generator output against a real consumer, not just typecheck.
 * Methods below this point (2FA TOTP, admin TOTP, QR) are not yet on the RouteContract pattern
 * and stay hand-written until their backend routes migrate.
 */
/** ALTCHA solution, sent as a header when the API asks for one. */
const botCheckHeaders = (solution: string | undefined) =>
  solution ? { headers: { "X-Tapiz-Altcha": solution } } : undefined;

export const authService = {
  login: (email: string, password: string, botSolution?: string) =>
    (botSolution
      ? apiClient.post("/auth/login", { email, password }, botCheckHeaders(botSolution))
      : authApi.authLogin({ email, password })) as unknown as Promise<{ data: LoginResult }>,

  /** The challenge to solve before signing in; `enabled: false` when the API does not ask. */
  botChallenge: () =>
    apiClient.get<{ enabled: boolean; challenge?: unknown }>("/auth/bot-challenge"),

  /** Rechecks the current session password without starting a new login or 2FA challenge. */
  unlockSession: (password: string) =>
    apiClient.post<{ ok: true }>("/auth/unlock-session", { password }),

  verify2FA: (email: string, code: string, challengeToken: string) =>
    authApi.authVerify2fa({ email, code, challengeToken }) as unknown as Promise<{ data: LoginResult }>,

  get2FAStatus: () =>
    authApi.authTwoFAStatus() as unknown as Promise<{ data: TwoFAStatus }>,

  toggle2FA: (enabled: boolean, method?: "email" | "totp") =>
    authApi.authToggle2fa({ enabled, method }),

  initTotpSetup: () =>
    apiClient.post<TotpSetupResult>("/auth/2fa/totp/init", {}),

  confirmTotpSetup: (totpCode: string) =>
    apiClient.post<{ recoveryCodes: string[]; message: string }>("/auth/2fa/totp/confirm", { totpCode }),

  adminInitTotpSetup: (tempToken: string) =>
    apiClient.post<TotpSetupResult>("/auth/admin/totp/init", {}, { headers: { Authorization: `Bearer ${tempToken}` } }),

  adminConfirmTotpSetup: (tempToken: string, totpCode: string) =>
    apiClient.post<{ token: string; role: string; firstName: string; lastName: string; recoveryCodes: string[] }>(
      "/auth/admin/totp/confirm", { totpCode }, { headers: { Authorization: `Bearer ${tempToken}` } }
    ),

  register: (data: RegisterDto, botSolution?: string) =>
    botSolution
      ? apiClient.post<{ message: string }>("/auth/register", data, botCheckHeaders(botSolution))
      : authApi.authRegister(data),

  resetStudentPassword: (studentId: number) =>
    authApi.authResetStudentPassword({ studentId }),

  changePassword: (currentPassword: string, newPassword: string) =>
    authApi.authChangePassword({ currentPassword, newPassword }),

  changePasswordAssistant: (currentPassword: string, newPassword: string) =>
    authApi.authChangePasswordAssistant({ currentPassword, newPassword }),

  requestPasswordReset: (email: string, botSolution?: string): Promise<{ data: { message: string } }> =>
    botSolution
      ? apiClient.post<{ message: string }>("/auth/request-password-reset", { email }, botCheckHeaders(botSolution))
      : authApi.authRequestPasswordReset({ email }),

  confirmPasswordReset: (token: string, newPassword: string): Promise<{ data: { message: string } }> =>
    authApi.authConfirmPasswordReset({ token, newPassword }),

  updateStudentProfile: (data: { firstName?: string; lastName?: string; grupa?: number | null; universityId?: number; facultyId?: number }) =>
    authApi.authUpdateStudentProfile(data),

  updateAssistantProfile: (data: { firstName?: string; lastName?: string; email?: string; universityId?: number; facultyId?: number }) =>
    authApi.authUpdateAssistantProfile(data),

  getStudentProfile: () =>
    authApi.authGetStudentProfile(),

  getAssistantProfile: () =>
    authApi.authGetAssistantProfile(),

  getAssistantEmailPreferences: () =>
    authApi.authGetAssistantEmailPreferences(),

  /**
   * `weeklyDigestEmailEnabled` is deprecated in favour of `digestCadence` (#71) but still accepted;
   * the API keeps the two in sync, and `digestCadence` wins if both are sent.
   */
  updateAssistantEmailPreferences: (data: {
    sessionSummaryEmailEnabled?: boolean;
    weeklyDigestEmailEnabled?: boolean;
    digestCadence?: DigestCadence;
  }) =>
    authApi.authUpdateAssistantEmailPreferences(data),

  /**
   * Minutes of inactivity before the web app locks for an assistant ("Sesija je zaključana"),
   * with the bounds the API accepts (5 min to 12 h).
   */
  getAssistantSessionLock: () =>
    authApi.authGetAssistantSessionLock(),

  updateAssistantSessionLock: (idleLockMinutes: number) =>
    authApi.authUpdateAssistantSessionLock({ idleLockMinutes }),

  /** Digest cadence (#71) — a student's only email preference. */
  getStudentEmailPreferences: () =>
    authApi.authGetStudentEmailPreferences(),

  updateStudentEmailPreferences: (data: { digestCadence?: DigestCadence }) =>
    authApi.authUpdateStudentEmailPreferences(data),

  getAdminProfile: () =>
    authApi.authGetAdminProfile(),

  approveStudent: (id: number) =>
    authApi.authApproveStudent(id),

  /**
   * Refreshes the session on demand, e.g. after a change that alters the JWT's claims.
   *
   * Sends the stored refresh token so this takes the same rotating branch of `/auth/refresh` as
   * the automatic interceptor refresh, and stores the replacement it returns. Posting an empty
   * body would fall back to the bearer-only branch: the old refresh token would stay live and
   * unspent, so this call would quietly weaken the rotation guarantee every other refresh keeps.
   */
  refreshToken: async () => {
    const refreshTokenUsed = getStoredRefreshToken();
    const response = await (authApi.authRefresh(
      refreshTokenUsed ? { refreshToken: refreshTokenUsed } : {},
    ) as unknown as Promise<{
      data: {
        token: string; role: string; firstName: string; lastName: string;
        refreshToken?: string | null;
      };
    }>);
    if (response.data?.refreshToken) storeRefreshToken(response.data.refreshToken);
    return response;
  },

  getUniversities: () =>
    institutionsApi.institutionListUniversities(),

  getFacultiesByUniversity: (universityId: number) =>
    institutionsApi.institutionListFacultiesByUniversity(universityId),

  getStudyProgramsByFaculty: (facultyId: number) =>
    institutionsApi.institutionListStudyProgramsByFaculty(facultyId),

  deactivateAccount: (password: string) =>
    authApi.authDeactivateAccount({ password }),

  deactivateStudentAccount: (password: string) =>
    authApi.authDeactivateStudentAccount({ password }),

  qrGenerate: () =>
    apiClient.post<{ token: string; expiresIn: number }>("/auth/qr/generate", {}),

  qrConfirm: (token: string) =>
    apiClient.post<{ ok: boolean }>("/auth/qr/confirm", { token }, { headers: { "X-Tapiz-Client": "qr-confirm" } }),

  qrPoll: (token: string) =>
    apiClient.get<{ status: "pending" | "expired" | "confirmed"; token?: string; role?: string; firstName?: string; lastName?: string }>(
      `/auth/qr/poll/${token}`
    ),

  // ── Passkeys / WebAuthn (#155) ───────────────────────────────────────────
  //
  // The ceremony options and the browser's response are passed through as opaque objects: their
  // shape is owned by the WebAuthn spec and `@simplewebauthn`, and re-declaring it here would
  // duplicate a definition that changes with the library rather than with our API.

  listPasskeys: () =>
    authApi.webauthnListCredentials() as unknown as Promise<{ data: PasskeyDto[] }>,

  beginPasskeyRegistration: () =>
    authApi.webauthnRegisterBegin({}) as unknown as Promise<{ data: PublicKeyOptions }>,

  finishPasskeyRegistration: (label: string, credential: unknown) =>
    authApi.webauthnRegisterFinish({
      label,
      credential: credential as WebauthnRegisterFinishRequest["credential"],
    }) as unknown as Promise<{ data: PasskeyDto }>,

  beginPasskeyLogin: () =>
    authApi.webauthnLoginBegin({}) as unknown as Promise<{ data: PublicKeyOptions & { handle: string } }>,

  finishPasskeyLogin: (handle: string, assertion: unknown) =>
    authApi.webauthnLoginFinish({
      handle,
      assertion: assertion as WebauthnLoginFinishRequest["assertion"],
    }) as unknown as Promise<{ data: LoginResult }>,

  deletePasskey: (id: number) =>
    authApi.webauthnDeleteCredential(id),

  listSignIns: () =>
    authApi.authSignInHistory() as unknown as Promise<{ data: SignInEventDto[] }>,

  // Hand-written only until the generated SDK is refreshed from the contract; no generated code
  // is edited in this feature branch.
  listActiveSessions: () =>
    apiClient.get<ActiveSessionDto[]>("/auth/sessions"),

  revokeActiveSession: (id: string) =>
    apiClient.delete<{ message: string }>(`/auth/sessions/${encodeURIComponent(id)}`),

  revokeOtherActiveSessions: () =>
    apiClient.post<{ message: string }>("/auth/sessions/revoke-others", {}),
};
