import * as bcrypt from "bcrypt";
import * as crypto from "crypto";
import { MessageCode } from "../../../../shared/errorCode";
import { Result, Ok, ErrCode } from "../../../../shared/result";
import { IEmailService } from "../../../../Domain/ports/IEmailService";
import { IAssistantRepository } from "../../../../Domain/repositories/assistant/IAssistantRepository";
import { IStudentBaseRepository } from "../../../../Domain/repositories/student/IStudentBaseRepository";
import type { Assistant } from "../../../../Domain/models/Assistant";
import type { Student } from "../../../../Domain/models/Student";
import type { ISuperAdminRepository } from "../../../../Domain/repositories/admin/ISuperAdminRepository";
import type { IFacultyManagerRepository } from "../../../../Domain/repositories/admin/IFacultyManagerRepository";
import {
  ITwoFactorService, TotpSetupResult, TwoFactorMethod,
} from "../../../../Domain/services/auth/twofa/ITwoFactorService";
import type { ITotpSetupService } from "../../../../Domain/services/auth/twofa/ITotpSetupService";
import { getReadyValkeyClient } from "../../../../Infrastructure/cache/valkeyClient";
import { TwoFaEntry, TwoFaIdentity } from "../../../../Domain/types";
import { generateCode } from "../../../../Domain/utils/generateCode";
import type { ILogger } from "../../../../Domain/ports/ILogger";
import { cacheKey } from "../../../../shared/cacheKey";
import { buildTotp } from "../../../../Infrastructure/utils/totpHelper";

const TWO_FA_TTL = 15 * 60;  // 15 min
/** Wrong guesses one challenge tolerates before it is discarded and the password step must be repeated. */
const MAX_TWO_FA_ATTEMPTS = 5;
/** A TOTP code is accepted for ±1 step (~90 s); remembering it that long makes it single-use. */
const TOTP_REPLAY_TTL = 90;
const TOTP_CODE = /^\d{6}$/;
const RECOVERY_CODE = /^[0-9A-F]{10}$/;

export class TwoFactorService implements ITwoFactorService {
  constructor(
    private readonly studentRepo: IStudentBaseRepository,
    private readonly assistantRepo: IAssistantRepository,
    private readonly emailService: IEmailService,
    private readonly logger: ILogger,
    private readonly totpSetup: ITotpSetupService,
    private readonly superAdminRepo?: ISuperAdminRepository,
    private readonly facultyManagerRepo?: IFacultyManagerRepository,
  ) {}

  // ── Email OTP ────────────────────────────────────────────────────────────

  async sendCode(email: string, identity: TwoFaIdentity): Promise<Result<string>> {
    const code = generateCode();
    const stored = await this._storeEntry(email, { code, id: identity.id, role: identity.role });
    if (!stored.ok) return stored;
    try {
      await this.emailService.send2FACode(email, code);
      return stored;
    } catch (e) {
      this.logger.error("2FA email delivery failed", e);
      return ErrCode(MessageCode.TWO_FA_DELIVERY_ERROR);
    }
  }

  // ── TOTP identity store (no email) ───────────────────────────────────────

  async storeIdentity(email: string, identity: TwoFaIdentity): Promise<Result<string>> {
    return this._storeEntry(email, { code: "__totp__", id: identity.id, role: identity.role });
  }

  private async _storeEntry(email: string, entry: TwoFaEntry): Promise<Result<string>> {
    try {
      const c = await getReadyValkeyClient();
      // Only the client that completed the password step receives this random credential.
      // Each attempt has an immutable key and independent expiry/budget, even for the same email.
      const challengeToken = crypto.randomBytes(32).toString("hex");
      await c.setex(this._challengeKey(email, challengeToken), TWO_FA_TTL, JSON.stringify(entry));
      return Ok(challengeToken);
    } catch (e) {
      this.logger.error("Greška pri upisu 2FA koda u Valkey", e);
      return ErrCode(MessageCode.TWO_FA_INTERNAL_ERROR);
    }
  }

  // ── Code verification ────────────────────────────────────────────────────

  /**
   * Completes a sign-in started by a correct password. The challenge stored by `sendCode` /
   * `storeIdentity` is the only proof of that first step, so without one nothing is accepted: a
   * TOTP or recovery code alone must never sign anyone in. Each challenge allows
   * `MAX_TWO_FA_ATTEMPTS` guesses and is consumed atomically on success.
   */
  async verifyCode(email: string, code: string, challengeToken: string): Promise<Result<TwoFaIdentity | null>> {
    if (!/^[a-f0-9]{64}$/.test(challengeToken)) return ErrCode(MessageCode.INVALID_OR_EXPIRED_CODE);
    const challengeKey = this._challengeKey(email, challengeToken);
    const attemptsKey = `${challengeKey}:attempts`;
    let entry: TwoFaEntry | null = null;
    let valkey: Awaited<ReturnType<typeof getReadyValkeyClient>>;
    try {
      valkey = await getReadyValkeyClient();
      const raw = await valkey.get(challengeKey);
      if (raw) entry = JSON.parse(raw);
    } catch (e) {
      this.logger.error("Greška pri čitanju 2FA koda iz Valkey-a", e);
      return ErrCode(MessageCode.TWO_FA_INTERNAL_ERROR);
    }
    if (!entry) return ErrCode(MessageCode.INVALID_OR_EXPIRED_CODE);

    try {
      // INCR is atomic, so parallel guesses cannot share one slot of the budget.
      const attempts = await valkey.incr(attemptsKey);
      if (attempts === 1) await valkey.expire(attemptsKey, TWO_FA_TTL);
      if (attempts > MAX_TWO_FA_ATTEMPTS) {
        await valkey.del(challengeKey, attemptsKey);
        return ErrCode(MessageCode.INVALID_OR_EXPIRED_CODE);
      }
    } catch (e) {
      this.logger.error("Greška pri brojanju 2FA pokušaja u Valkey-u", e);
      return ErrCode(MessageCode.TWO_FA_INTERNAL_ERROR);
    }

    const identity: TwoFaIdentity = { id: entry.id, role: entry.role };
    const verified = entry.code === "__totp__"
      ? (await this._verifyTotpCode(identity, code)) === "ok"
      : this._matchesEmailCode(entry.code, code);
    if (!verified) return ErrCode(MessageCode.INVALID_OR_EXPIRED_CODE);

    try {
      // Of two concurrent requests carrying the right code, only the one whose DEL removed the
      // challenge signs in.
      const removed = await valkey.del(challengeKey);
      await valkey.del(attemptsKey);
      if (removed !== 1) return ErrCode(MessageCode.INVALID_OR_EXPIRED_CODE);
    } catch (e) {
      this.logger.error("Greška pri brisanju 2FA izazova iz Valkey-a", e);
      return ErrCode(MessageCode.TWO_FA_INTERNAL_ERROR);
    }
    return Ok(identity);
  }

  private _challengeKey(email: string, challengeToken: string): string {
    // Cache diagnostics must not reveal a usable first-step credential.
    return cacheKey("2fa", email, crypto.createHash("sha256").update(challengeToken).digest("hex"));
  }

  private _matchesEmailCode(expectedCode: string, code: string): boolean {
    if (code.length !== expectedCode.length) return false;
    return crypto.timingSafeEqual(Buffer.from(expectedCode), Buffer.from(code));
  }

  // ── Toggle / status ──────────────────────────────────────────────────────

  async toggle2FA(userId: number, role: "assistant" | "student", enabled: boolean, method: TwoFactorMethod = "email"): Promise<Result<void>> {
    if (role === "assistant") {
      const r = await this.assistantRepo.findById(userId);
      if (!r.ok) return r;
      if (!r.value) return ErrCode(MessageCode.USER_NOT_FOUND);
      r.value.twoFactorEnabled = enabled;
      r.value.twoFactorMethod  = enabled ? method : "email";
      if (!enabled) { r.value.totpSecret = null; r.value.totpRecoveryCodes = null; }
      const upd = await this.assistantRepo.update(r.value);
      return upd.ok ? Ok(undefined) : upd;
    }
    const r = await this.studentRepo.findByIdFull(userId);
    if (!r.ok) return r;
    if (!r.value) return ErrCode(MessageCode.USER_NOT_FOUND);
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
      if (!r.value) return ErrCode(MessageCode.USER_NOT_FOUND);
      return Ok({ enabled: r.value.twoFactorEnabled, method: (r.value.twoFactorMethod as TwoFactorMethod) ?? "email" });
    }
    const r = await this.studentRepo.findByIdFull(userId);
    if (!r.ok) return r;
    if (!r.value) return ErrCode(MessageCode.USER_NOT_FOUND);
    return Ok({ enabled: r.value.twoFactorEnabled, method: (r.value.twoFactorMethod as TwoFactorMethod) ?? "email" });
  }

  // ── TOTP setup (delegated) ────────────────────────────────────────────────

  initTotpSetup(userId: number, role: "assistant" | "student", appName?: string): Promise<Result<TotpSetupResult>> {
    return this.totpSetup.initTotpSetup(userId, role, appName);
  }

  initAdminTotpSetup(userId: number, email: string): Promise<Result<TotpSetupResult>> {
    return this.totpSetup.initAdminTotpSetup(userId, email);
  }

  confirmAdminTotpSetup(userId: number, totpCode: string): Promise<Result<{ hashedCodes: string[]; secret: string; plainCodes: string[] }>> {
    return this.totpSetup.confirmAdminTotpSetup(userId, totpCode);
  }

  confirmTotpSetup(userId: number, role: "assistant" | "student", totpCode: string): Promise<Result<string[]>> {
    return this.totpSetup.confirmTotpSetup(userId, role, totpCode);
  }

  // ── Private: TOTP/recovery verification ──────────────────────────────────

  private async _verifyTotpCode(identity: TwoFaIdentity, code: string): Promise<"ok" | "invalid" | "no_secret"> {
    if (!RECOVERY_CODE.test(code.toUpperCase())) return this._verifyTotpOrRecoveryCode(identity, code);
    // Serialize recovery-list read/modify/write per account, including independent login challenges.
    // Without this, simultaneous uses of different codes could overwrite the other's removal.
    const lockKey = cacheKey("2fa-recovery-lock", identity.role, identity.id);
    const lockToken = crypto.randomBytes(16).toString("hex");
    const client = await getReadyValkeyClient();
    if (await client.set(lockKey, lockToken, "EX", 30, "NX") !== "OK") return "invalid";
    try {
      return await this._verifyTotpOrRecoveryCode(identity, code);
    } finally {
      await client.eval("if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) else return 0 end", 1, lockKey, lockToken)
        .catch(e => this.logger.error("2FA recovery lock cleanup failed", e));
    }
  }

  private async _verifyTotpOrRecoveryCode(identity: TwoFaIdentity, code: string): Promise<"ok" | "invalid" | "no_secret"> {
    let totpSecret: string | null = null;
    let totpRecoveryCodes: string | null = null;
    // Retain fetched record to avoid a second findById inside the recovery-code branch.
    let assistantRecord: Assistant | null = null;
    let studentRecord: Student | null = null;

    if (identity.role === "assistant") {
      const r = await this.assistantRepo.findById(identity.id);
      if (!r.ok || !r.value) return "no_secret";
      assistantRecord = r.value;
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
      studentRecord = r.value;
      totpSecret = r.value.totpSecret;
      totpRecoveryCodes = r.value.totpRecoveryCodes;
    }

    if (totpSecret && TOTP_CODE.test(code)) {
      let valid = false;
      try {
        valid = buildTotp(totpSecret).validate({ token: code, window: 1 }) !== null;
      } catch { /* otpauth not available */ }
      if (valid) return (await this._claimTotpCode(identity, code)) ? "ok" : "invalid";
    }

    // Recovery codes are 10 hex chars. Only that shape reaches bcrypt, so a wrong 6-digit guess
    // never costs one bcrypt comparison per stored recovery code.
    const recoveryCode = code.trim().toUpperCase();
    if (totpRecoveryCodes && RECOVERY_CODE.test(recoveryCode)) {
      let hashed: string[];
      try {
        hashed = JSON.parse(totpRecoveryCodes) as string[];
      } catch {
        return "invalid";
      }
      const matches = await Promise.all(hashed.map(h => bcrypt.compare(recoveryCode, h)));
      const matchIdx = matches.indexOf(true);
      if (matchIdx !== -1) {
        // Two independent password challenges can verify concurrently. Claim before updating a
        // snapshot of the recovery list, so the same recovery code cannot win both requests.
        if (!(await this._claimTotpCode(identity, recoveryCode))) return "invalid";
        hashed.splice(matchIdx, 1);
        // Fail closed: the consumed recovery code must be invalidated in the DB
        // before we accept it. If the write fails (or throws), do NOT return "ok"
        // — otherwise the single-use code would remain valid and replayable.
        let persisted = false;
        try {
          if (identity.role === "assistant" && assistantRecord) {
            assistantRecord.totpRecoveryCodes = JSON.stringify(hashed);
            persisted = (await this.assistantRepo.update(assistantRecord)).ok;
          } else if (identity.role === "super_admin" && this.superAdminRepo && totpSecret) {
            persisted = (await this.superAdminRepo.updateTotp(identity.id, totpSecret, JSON.stringify(hashed))).ok;
          } else if (identity.role === "faculty_manager" && this.facultyManagerRepo && totpSecret) {
            persisted = (await this.facultyManagerRepo.updateTotp(identity.id, totpSecret, JSON.stringify(hashed))).ok;
          } else if (studentRecord) {
            studentRecord.totpRecoveryCodes = JSON.stringify(hashed);
            persisted = (await this.studentRepo.update(studentRecord)).ok;
          }
        } catch (e) {
          this.logger.error("Greška pri poništavanju iskorišćenog 2FA recovery koda", e);
          persisted = false;
        }
        if (!persisted) {
          this.logger.error("2FA recovery kod nije poništen u bazi — odbijam prijavu (fail-closed)");
          return "invalid";
        }
        return "ok";
      }
    }

    return totpSecret || totpRecoveryCodes ? "invalid" : "no_secret";
  }

  /** Marks a TOTP code as used for this user; false when it was already used (replay). Fails closed. */
  private async _claimTotpCode(identity: TwoFaIdentity, code: string): Promise<boolean> {
    try {
      const valkey = await getReadyValkeyClient();
      const set = await valkey.set(cacheKey("totp-used", identity.role, identity.id, code), "1", "EX", TOTP_REPLAY_TTL, "NX");
      return set === "OK";
    } catch (e) {
      this.logger.error("Greška pri beleženju iskorišćenog TOTP koda", e);
      return false;
    }
  }
}
