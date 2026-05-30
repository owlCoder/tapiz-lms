import * as bcrypt from "bcryptjs";
import * as crypto from "crypto";
import { StatusByCode, ErrorCode } from "../../../../shared/errorCode";
import { Result, Err, Ok } from "../../../../shared/result";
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
import { getValkeyClient } from "../../../../Infrastructure/cache/valkeyClient";
import { TwoFaEntry, TwoFaIdentity } from "../../../../Domain/types";
import { generateCode } from "../../../../Domain/utils/generateCode";
import type { ILogger } from "../../../../Domain/ports/ILogger";
import { cacheKey } from "../../../../shared/cacheKey";
import { TotpSetupService } from "./TotpSetupService";
import { buildTotp } from "../../../../Infrastructure/utils/totpHelper";

const TWO_FA_TTL = 15 * 60;  // 15 min

export class TwoFactorService implements ITwoFactorService {
  private readonly totpSetup: TotpSetupService;

  constructor(
    private readonly studentRepo: IStudentBaseRepository,
    private readonly assistantRepo: IAssistantRepository,
    private readonly emailService: IEmailService,
    private readonly logger: ILogger,
    private readonly superAdminRepo?: ISuperAdminRepository,
    private readonly facultyManagerRepo?: IFacultyManagerRepository,
  ) {
    this.totpSetup = new TotpSetupService(studentRepo, assistantRepo);
  }

  // ── Email OTP ────────────────────────────────────────────────────────────

  async sendCode(email: string, identity: TwoFaIdentity): Promise<Result<void>> {
    const code = generateCode();
    const stored = await this._storeEntry(email, { code, id: identity.id, role: identity.role });
    if (!stored.ok) return stored;
    try { await this.emailService.send2FACode(email, code); } catch (e) { this.logger.error("Greška pri slanju email 2FA koda", e); }
    return Ok(undefined);
  }

  // ── TOTP identity store (no email) ───────────────────────────────────────

  async storeIdentity(email: string, identity: TwoFaIdentity): Promise<Result<void>> {
    return this._storeEntry(email, { code: "__totp__", id: identity.id, role: identity.role });
  }

  private async _storeEntry(email: string, entry: TwoFaEntry): Promise<Result<void>> {
    try {
      await getValkeyClient().setex(cacheKey("2fa", email), TWO_FA_TTL, JSON.stringify(entry));
      return Ok(undefined);
    } catch {
      return Err("Greška pri čuvanju 2FA koda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  // ── Code verification ────────────────────────────────────────────────────

  async verifyCode(email: string, code: string): Promise<Result<TwoFaIdentity | null>> {
    let cachedEntry: TwoFaEntry | null = null;
    try {
      const raw = await getValkeyClient().get(cacheKey("2fa", email));
      if (raw) cachedEntry = JSON.parse(raw);
    } catch {
      return Err("Greška pri proveri 2FA koda", StatusByCode[ErrorCode.INTERNAL]);
    }

    if (cachedEntry && cachedEntry.code !== "__totp__") {
      const expected = Buffer.from(cachedEntry.code);
      const provided = Buffer.from(code.padEnd(cachedEntry.code.length, "\0").slice(0, cachedEntry.code.length));
      const match = expected.length === provided.length && crypto.timingSafeEqual(expected, provided);
      if (!match)
        return Err("Pogrešan ili istekao kod", StatusByCode[ErrorCode.UNAUTHORIZED]);
      await getValkeyClient().del(cacheKey("2fa", email));
      return Ok({ id: cachedEntry.id, role: cachedEntry.role });
    }

    if (cachedEntry && cachedEntry.code === "__totp__") {
      const identity = { id: cachedEntry.id, role: cachedEntry.role };
      const totpResult = await this._verifyTotpCode(identity, code);
      if (totpResult === "ok") {
        await getValkeyClient().del(cacheKey("2fa", email));
        return Ok(identity);
      }
      if (totpResult === "invalid")
        return Err("Pogrešan ili istekao kod", StatusByCode[ErrorCode.UNAUTHORIZED]);
    }

    return this._verifyTotpOrRecoveryFromDB(email, code);
  }

  // ── Toggle / status ──────────────────────────────────────────────────────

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

    if (totpSecret) {
      try {
        const totp = buildTotp(totpSecret);
        const delta = totp.validate({ token: code, window: 1 });
        if (delta !== null) return "ok";
      } catch { /* otpauth not available */ }
    }

    if (totpRecoveryCodes) {
      const hashed: string[] = JSON.parse(totpRecoveryCodes);
      const matches = await Promise.all(hashed.map(h => bcrypt.compare(code, h)));
      const matchIdx = matches.indexOf(true);
      if (matchIdx !== -1) {
        hashed.splice(matchIdx, 1);
        if (identity.role === "assistant" && assistantRecord) {
          assistantRecord.totpRecoveryCodes = JSON.stringify(hashed);
          await this.assistantRepo.update(assistantRecord).catch(() => {});
        } else if (identity.role === "super_admin" && this.superAdminRepo && totpSecret) {
          await this.superAdminRepo.updateTotp(identity.id, totpSecret, JSON.stringify(hashed)).catch(() => {});
        } else if (identity.role === "faculty_manager" && this.facultyManagerRepo && totpSecret) {
          await this.facultyManagerRepo.updateTotp(identity.id, totpSecret, JSON.stringify(hashed)).catch(() => {});
        } else if (studentRecord) {
          studentRecord.totpRecoveryCodes = JSON.stringify(hashed);
          await this.studentRepo.update(studentRecord).catch(() => {});
        }
        return "ok";
      }
    }

    return totpSecret || totpRecoveryCodes ? "invalid" : "no_secret";
  }

  private async _verifyTotpOrRecoveryFromDB(email: string, code: string): Promise<Result<TwoFaIdentity | null>> {
    const [saResult, fmResult, aResult, sResult] = await Promise.all([
      this.superAdminRepo ? this.superAdminRepo.findByEmail(email).catch(() => null) : Promise.resolve(null),
      this.facultyManagerRepo ? this.facultyManagerRepo.findByEmail(email).catch(() => null) : Promise.resolve(null),
      this.assistantRepo.findByEmail(email).catch(() => null),
      this.studentRepo.findByEmail(email).catch(() => null),
    ]);

    if (saResult?.ok && saResult.value) {
      const sa = saResult.value;
      const result = await this._verifyTotpCode({ id: sa.id, role: "super_admin" as TwoFaIdentity["role"] }, code);
      if (result === "ok") return Ok({ id: sa.id, role: "super_admin" as TwoFaIdentity["role"] });
    }

    if (fmResult?.ok && fmResult.value) {
      const fm = fmResult.value;
      const result = await this._verifyTotpCode({ id: fm.id, role: "faculty_manager" as TwoFaIdentity["role"] }, code);
      if (result === "ok") return Ok({ id: fm.id, role: "faculty_manager" as TwoFaIdentity["role"] });
    }

    const assistant = aResult?.ok ? aResult.value : null;
    const student   = sResult?.ok ? sResult.value : null;
    const user      = assistant ?? student;
    if (!user) return Err("Pogrešan ili istekao kod", StatusByCode[ErrorCode.UNAUTHORIZED]);
    const role: "assistant" | "student" = assistant ? "assistant" : "student";

    const result = await this._verifyTotpCode({ id: user.id, role }, code);
    if (result === "ok") return Ok({ id: user.id, role });
    return Err("Pogrešan ili istekao kod", StatusByCode[ErrorCode.UNAUTHORIZED]);
  }
}
