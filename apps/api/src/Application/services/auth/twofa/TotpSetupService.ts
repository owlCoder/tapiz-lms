import * as bcrypt from "bcryptjs";
import * as crypto from "crypto";
import { Result, Err, Ok } from "../../../../shared/result";
import { StatusByCode, ErrorCode } from "../../../../shared/errorCode";
import type { IAssistantRepository } from "../../../../Domain/repositories/assistant/IAssistantRepository";
import type { IStudentBaseRepository } from "../../../../Domain/repositories/student/IStudentBaseRepository";
import type { ISuperAdminRepository } from "../../../../Domain/repositories/admin/ISuperAdminRepository";
import type { IFacultyManagerRepository } from "../../../../Domain/repositories/admin/IFacultyManagerRepository";
import type { TotpSetupResult } from "../../../../Domain/services/auth/twofa/ITwoFactorService";
import { getValkeyClient } from "../../../../Infrastructure/cache/valkeyClient";
import { cacheKey } from "../../../../shared/cacheKey";

const TOTP_SETUP_TTL = 10 * 60;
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

export class TotpSetupService {
  constructor(
    private readonly studentRepo: IStudentBaseRepository,
    private readonly assistantRepo: IAssistantRepository,
    private readonly superAdminRepo?: ISuperAdminRepository,
    private readonly facultyManagerRepo?: IFacultyManagerRepository,
  ) {}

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
