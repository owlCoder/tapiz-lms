import * as bcrypt from "bcryptjs";
import * as crypto from "crypto";
import { StatusByCode, ErrorCode } from "../../../../shared/errorCode";
import { Result, Err, Ok } from "../../../../shared/result";
import { IEmailService } from "../../../../Domain/ports/IEmailService";
import { IAssistantRepository } from "../../../../Domain/repositories/assistant/IAssistantRepository";
import { IStudentBaseRepository } from "../../../../Domain/repositories/student/IStudentBaseRepository";
import type { ISuperAdminRepository } from "../../../../Domain/repositories/admin/ISuperAdminRepository";
import type { IFacultyManagerRepository } from "../../../../Domain/repositories/admin/IFacultyManagerRepository";
import {
  ITwoFactorService, TotpSetupResult, TwoFactorMethod,
} from "../../../../Domain/services/auth/twofa/ITwoFactorService";
import { getValkeyClient } from "../../../../Infrastructure/cache/valkeyClient";
import { TwoFaEntry, TwoFaIdentity } from "../../../../Domain/types";
import { generateCode } from "../../../../Domain/utils/generateCode";
import type { ILogger } from "../../../../Domain/ports/ILogger";
import { cacheKey } from "../../../../shared/cacheKey";

const TWO_FA_TTL    = 15 * 60;   // 15 min — email OTP + TOTP identity window
const TOTP_SETUP_TTL = 10 * 60;  // 10 min — TOTP setup confirmation window
const RECOVERY_CODE_COUNT = 8;
const BCRYPT_ROUNDS = 10;

async function getTOTP(secret: string): Promise<{ validate: (opts: { token: string; window: number }) => number | null }> {
  const OTPAuth = await import("otpauth") as any;
  return new OTPAuth.TOTP({ secret: OTPAuth.Secret.fromBase32(secret), digits: 6, period: 30 });
}

async function generateTOTPSetup(email: string, appName: string): Promise<{ otpauthUrl: string; base32: string }> {
  const OTPAuth = await import("otpauth") as any;
  const secret = new OTPAuth.Secret({ size: 20 });
  const totp = new OTPAuth.TOTP({ issuer: appName, label: email, algorithm: "SHA1", digits: 6, period: 30, secret });
  return { otpauthUrl: totp.toString(), base32: secret.base32 };
}

export class TwoFactorService implements ITwoFactorService {
  constructor(
    private readonly studentRepo: IStudentBaseRepository,
    private readonly assistantRepo: IAssistantRepository,
    private readonly emailService: IEmailService,
    private readonly logger: ILogger,
    private readonly superAdminRepo?: ISuperAdminRepository,
    private readonly facultyManagerRepo?: IFacultyManagerRepository,
  ) {}

  // ── Email OTP send ────────────────────────────────────────────────────────

  async sendCode(email: string, identity: TwoFaIdentity): Promise<Result<void>> {
    const code = generateCode();
    const entry: TwoFaEntry = { code, id: identity.id, role: identity.role };
    try {
      await getValkeyClient().setex(cacheKey("2fa", email), TWO_FA_TTL, JSON.stringify(entry));
    } catch {
      return Err("Greška pri čuvanju 2FA koda", StatusByCode[ErrorCode.INTERNAL]);
    }
    try { await this.emailService.send2FACode(email, code); } catch (e) { this.logger.error("Greška pri slanju email 2FA koda", e); }
    return Ok(undefined);
  }

  // ── TOTP identity store (no email) ────────────────────────────────────────
  // For TOTP users: we store the identity in Valkey under the same key pattern
  // so verify2FA can resolve the user without re-querying the DB.
  // We do NOT store a code — the code is validated against the TOTP secret instead.

  async storeIdentity(email: string, identity: TwoFaIdentity): Promise<Result<void>> {
    // Use a sentinel code that can never match a real 6-digit OTP so the email
    // OTP branch in verifyCode always misses and falls through to TOTP validation.
    const entry: TwoFaEntry = { code: "__totp__", id: identity.id, role: identity.role };
    try {
      await getValkeyClient().setex(cacheKey("2fa", email), TWO_FA_TTL, JSON.stringify(entry));
    } catch {
      return Err("Greška pri čuvanju identiteta", StatusByCode[ErrorCode.INTERNAL]);
    }
    return Ok(undefined);
  }

  // ── Code verification ─────────────────────────────────────────────────────

  async verifyCode(email: string, code: string): Promise<Result<TwoFaIdentity | null>> {
    let cachedEntry: TwoFaEntry | null = null;
    try {
      const raw = await getValkeyClient().get(cacheKey("2fa", email));
      if (raw) cachedEntry = JSON.parse(raw);
    } catch {
      return Err("Greška pri proveri 2FA koda", StatusByCode[ErrorCode.INTERNAL]);
    }

    // ── Email OTP path ────────────────────────────────────────────────────
    // Only accept as email OTP if the stored code is a real 6-digit number
    // (not the TOTP sentinel "__totp__").
    if (cachedEntry && cachedEntry.code !== "__totp__") {
      const expected = Buffer.from(cachedEntry.code);
      const provided = Buffer.from(code.padEnd(cachedEntry.code.length, "\0").slice(0, cachedEntry.code.length));
      const match = expected.length === provided.length && crypto.timingSafeEqual(expected, provided);
      if (!match)
        return Err("Pogrešan ili istekao kod", StatusByCode[ErrorCode.UNAUTHORIZED]);
      await getValkeyClient().del(cacheKey("2fa", email));
      return Ok({ id: cachedEntry.id, role: cachedEntry.role });
    }

    // ── TOTP / recovery code path ─────────────────────────────────────────
    // Identity is already in Valkey (storeIdentity was called in login).
    // Validate the code against the user's totpSecret.
    if (cachedEntry && cachedEntry.code === "__totp__") {
      const identity = { id: cachedEntry.id, role: cachedEntry.role };
      const totpResult = await this._verifyTotpCode(identity, code);
      if (totpResult === "ok") {
        await getValkeyClient().del(cacheKey("2fa", email));
        return Ok(identity);
      }
      if (totpResult === "invalid")
        return Err("Pogrešan ili istekao kod", StatusByCode[ErrorCode.UNAUTHORIZED]);
      // totpResult === "no_secret" — fall through to DB lookup as last resort
    }

    // ── Fallback: no Valkey entry (e.g. expired) — try DB ─────────────────
    return this._verifyTotpOrRecoveryFromDB(email, code);
  }

  private async _verifyTotpCode(
    identity: TwoFaIdentity,
    code: string,
  ): Promise<"ok" | "invalid" | "no_secret"> {
    let totpSecret: string | null = null;
    let totpRecoveryCodes: string | null = null;

    if (identity.role === "assistant") {
      const r = await this.assistantRepo.findById(identity.id);
      if (!r.ok || !r.value) return "no_secret";
      totpSecret = r.value.totpSecret;
      totpRecoveryCodes = r.value.totpRecoveryCodes;
    } else if (identity.role === "super_admin") {
      if (!this.superAdminRepo) return "no_secret";
      const r = await this.superAdminRepo.findById(identity.id);
      if (!r.ok || !r.value) return "no_secret";
      totpSecret = r.value.totpSecret ?? null;
      totpRecoveryCodes = r.value.totpRecoveryCodes ?? null;
    } else if (identity.role === "faculty_manager") {
      if (!this.facultyManagerRepo) return "no_secret";
      const r = await this.facultyManagerRepo.findById(identity.id);
      if (!r.ok || !r.value) return "no_secret";
      totpSecret = r.value.totpSecret ?? null;
      totpRecoveryCodes = r.value.totpRecoveryCodes ?? null;
    } else {
      const r = await this.studentRepo.findByIdFull(identity.id);
      if (!r.ok || !r.value) return "no_secret";
      totpSecret = r.value.totpSecret;
      totpRecoveryCodes = r.value.totpRecoveryCodes;
    }

    // Try TOTP
    if (totpSecret) {
      try {
        const totp = await getTOTP(totpSecret);
        const delta = totp.validate({ token: code, window: 1 });
        if (delta !== null) return "ok";
      } catch { /* otpauth not available */ }
    }

    // Try recovery codes
    if (totpRecoveryCodes) {
      const hashed: string[] = JSON.parse(totpRecoveryCodes);
      for (let i = 0; i < hashed.length; i++) {
        const match = await bcrypt.compare(code, hashed[i]);
        if (match) {
          hashed.splice(i, 1);
          // Burn used recovery code
          if (identity.role === "assistant") {
            const r = await this.assistantRepo.findById(identity.id);
            if (r.ok && r.value) {
              r.value.totpRecoveryCodes = JSON.stringify(hashed);
              await this.assistantRepo.update(r.value).catch(() => {});
            }
          } else if (identity.role === "super_admin" && this.superAdminRepo && totpSecret) {
            await this.superAdminRepo.updateTotp(identity.id, totpSecret, JSON.stringify(hashed)).catch(() => {});
          } else if (identity.role === "faculty_manager" && this.facultyManagerRepo && totpSecret) {
            await this.facultyManagerRepo.updateTotp(identity.id, totpSecret, JSON.stringify(hashed)).catch(() => {});
          } else {
            const r = await this.studentRepo.findByIdFull(identity.id);
            if (r.ok && r.value) {
              r.value.totpRecoveryCodes = JSON.stringify(hashed);
              await this.studentRepo.update(r.value).catch(() => {});
            }
          }
          return "ok";
        }
      }
    }

    return totpSecret || totpRecoveryCodes ? "invalid" : "no_secret";
  }

  // Fallback when Valkey entry is gone (expired TTL) — look up user by email
  private async _verifyTotpOrRecoveryFromDB(email: string, code: string): Promise<Result<TwoFaIdentity | null>> {
    // Check super_admin first
    if (this.superAdminRepo) {
      const saResult = await this.superAdminRepo.findByEmail(email).catch(() => null);
      if (saResult?.ok && saResult.value) {
        const sa = saResult.value;
        const result = await this._verifyTotpCode({ id: sa.id, role: "super_admin" as TwoFaIdentity["role"] }, code);
        if (result === "ok") return Ok({ id: sa.id, role: "super_admin" as TwoFaIdentity["role"] });
      }
    }

    // Check faculty_manager
    if (this.facultyManagerRepo) {
      const fmResult = await this.facultyManagerRepo.findByEmail(email).catch(() => null);
      if (fmResult?.ok && fmResult.value) {
        const fm = fmResult.value;
        const result = await this._verifyTotpCode({ id: fm.id, role: "faculty_manager" as TwoFaIdentity["role"] }, code);
        if (result === "ok") return Ok({ id: fm.id, role: "faculty_manager" as TwoFaIdentity["role"] });
      }
    }

    const [aResult, sResult] = await Promise.all([
      this.assistantRepo.findByEmail(email).catch(() => null),
      this.studentRepo.findByEmail(email).catch(() => null),
    ]);
    const assistant = aResult?.ok ? aResult.value : null;
    const student   = sResult?.ok ? sResult.value : null;
    const user      = assistant ?? student;
    if (!user) return Err("Pogrešan ili istekao kod", StatusByCode[ErrorCode.UNAUTHORIZED]);
    const role: "assistant" | "student" = assistant ? "assistant" : "student";

    const result = await this._verifyTotpCode({ id: user.id, role }, code);
    if (result === "ok") return Ok({ id: user.id, role });
    return Err("Pogrešan ili istekao kod", StatusByCode[ErrorCode.UNAUTHORIZED]);
  }

  // ── toggle / status ───────────────────────────────────────────────────────

  async toggle2FA(userId: number, role: "assistant" | "student", enabled: boolean, method: TwoFactorMethod = "email"): Promise<Result<void>> {
    if (role === "assistant") {
      const r = await this.assistantRepo.findById(userId);
      if (!r.ok) return r;
      if (!r.value) return Err("Korisnik nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      r.value.twoFactorEnabled = enabled;
      r.value.twoFactorMethod  = enabled ? method : "email";
      if (!enabled) { r.value.totpSecret = null; r.value.totpRecoveryCodes = null; }
      const upd = await this.assistantRepo.update(r.value);
      return upd.ok ? Ok(undefined) : upd;
    }
    const r = await this.studentRepo.findByIdFull(userId);
    if (!r.ok) return r;
    if (!r.value) return Err("Korisnik nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    r.value.twoFactorEnabled = enabled;
    r.value.twoFactorMethod  = enabled ? method : "email";
    if (!enabled) { r.value.totpSecret = null; r.value.totpRecoveryCodes = null; }
    const upd = await this.studentRepo.update(r.value);
    return upd.ok ? Ok(undefined) : upd;
  }

  async get2FAStatus(userId: number, role: "assistant" | "student"): Promise<Result<{ enabled: boolean; method: TwoFactorMethod }>> {
    if (role === "assistant") {
      const r = await this.assistantRepo.findById(userId);
      if (!r.ok) return r;
      if (!r.value) return Err("Korisnik nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      return Ok({ enabled: r.value.twoFactorEnabled, method: (r.value.twoFactorMethod as TwoFactorMethod) ?? "email" });
    }
    const r = await this.studentRepo.findByIdFull(userId);
    if (!r.ok) return r;
    if (!r.value) return Err("Korisnik nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok({ enabled: r.value.twoFactorEnabled, method: (r.value.twoFactorMethod as TwoFactorMethod) ?? "email" });
  }

  // ── TOTP setup ────────────────────────────────────────────────────────────

  async initTotpSetup(userId: number, role: "assistant" | "student", appName = "Tapiz"): Promise<Result<TotpSetupResult>> {
    let email = "";
    if (role === "assistant") {
      const r = await this.assistantRepo.findById(userId);
      if (!r.ok) return r;
      if (!r.value) return Err("Korisnik nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      email = r.value.email;
    } else {
      const r = await this.studentRepo.findByIdFull(userId);
      if (!r.ok) return r;
      if (!r.value) return Err("Korisnik nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      email = r.value.email;
    }
    const { otpauthUrl, base32 } = await generateTOTPSetup(email, appName);
    const plainCodes = Array.from({ length: RECOVERY_CODE_COUNT }, () =>
      crypto.randomBytes(5).toString("hex").toUpperCase()
    );
    await getValkeyClient().setex(
      cacheKey("totp-setup", role, userId),
      TOTP_SETUP_TTL,
      JSON.stringify({ secret: base32, plainCodes }),
    );
    return Ok({ otpauthUrl, secret: base32, recoveryCodes: plainCodes });
  }

  async initAdminTotpSetup(userId: number, email: string): Promise<Result<TotpSetupResult>> {
    const { otpauthUrl, base32 } = await generateTOTPSetup(email, "Tapiz");
    const plainCodes = Array.from({ length: RECOVERY_CODE_COUNT }, () =>
      crypto.randomBytes(5).toString("hex").toUpperCase()
    );
    await getValkeyClient().setex(
      cacheKey("totp-setup", "super_admin", userId),
      TOTP_SETUP_TTL,
      JSON.stringify({ secret: base32, plainCodes }),
    );
    return Ok({ otpauthUrl, secret: base32, recoveryCodes: plainCodes });
  }

  async confirmAdminTotpSetup(userId: number, totpCode: string): Promise<Result<{ hashedCodes: string[]; secret: string; plainCodes: string[] }>> {
    const raw = await getValkeyClient().get(cacheKey("totp-setup", "super_admin", userId));
    if (!raw) return Err("Sesija podešavanja je istekla — pokrenite proces ponovo", StatusByCode[ErrorCode.UNAUTHORIZED]);

    const { secret, plainCodes } = JSON.parse(raw) as { secret: string; plainCodes: string[] };
    const totp = await getTOTP(secret);
    const delta = totp.validate({ token: totpCode, window: 1 });
    if (delta === null)
      return Err("Kod nije ispravan — proverite da li je vreme na uređaju ispravno", StatusByCode[ErrorCode.UNAUTHORIZED]);

    const hashedCodes: string[] = await Promise.all(plainCodes.map((c) => bcrypt.hash(c, BCRYPT_ROUNDS)));
    return Ok({ hashedCodes, secret, plainCodes });
  }

  async confirmTotpSetup(userId: number, role: "assistant" | "student", totpCode: string): Promise<Result<string[]>> {
    const raw = await getValkeyClient().get(cacheKey("totp-setup", role, userId));
    if (!raw) return Err("Sesija podešavanja je istekla — pokrenite proces ponovo", StatusByCode[ErrorCode.UNAUTHORIZED]);

    const { secret, plainCodes } = JSON.parse(raw) as { secret: string; plainCodes: string[] };
    const totp = await getTOTP(secret);
    const delta = totp.validate({ token: totpCode, window: 1 });
    if (delta === null)
      return Err("Kod nije ispravan — proverite da li je vreme na uređaju ispravno", StatusByCode[ErrorCode.UNAUTHORIZED]);

    const hashedCodes = await Promise.all(plainCodes.map((c) => bcrypt.hash(c, BCRYPT_ROUNDS)));

    if (role === "assistant") {
      const r = await this.assistantRepo.findById(userId);
      if (!r.ok) return r;
      r.value.twoFactorEnabled    = true;
      r.value.twoFactorMethod     = "totp";
      r.value.totpSecret          = secret;
      r.value.totpRecoveryCodes   = JSON.stringify(hashedCodes);
      const upd = await this.assistantRepo.update(r.value);
      if (!upd.ok) return upd;
    } else {
      const r = await this.studentRepo.findByIdFull(userId);
      if (!r.ok) return r;
      r.value.twoFactorEnabled    = true;
      r.value.twoFactorMethod     = "totp";
      r.value.totpSecret          = secret;
      r.value.totpRecoveryCodes   = JSON.stringify(hashedCodes);
      const upd = await this.studentRepo.update(r.value);
      if (!upd.ok) return upd;
    }

    await getValkeyClient().del(cacheKey("totp-setup", role, userId));
    return Ok(plainCodes);
  }
}

