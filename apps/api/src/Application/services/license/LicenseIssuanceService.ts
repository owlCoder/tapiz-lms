import type { License } from "../../../Domain/models/License";
import type { ILicenseRepository } from "../../../Domain/repositories/license/ILicenseRepository";
import type { IssueLicenseDto, LicenseActionResultDto, SendLicenseDto } from "../../../Domain/dto/license/licenseDtos";
import { isPlanType } from "../../../Domain/types";
import { Err, Ok, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { LicenseMailClient } from "./LicenseMailClient";
import { isValidLicenseKeyFormat, makeLicenseKey, normalizeLicenseKey } from "../../../Domain/utils/licenseKey";
import { addDays } from "./licenseShared";
import { LicenseAuditLogger } from "./LicenseAuditLogger";

export class LicenseIssuanceService {
  constructor(
    private readonly licenseRepo: ILicenseRepository,
    private readonly auditLogger: LicenseAuditLogger,
    private readonly mailClient?: LicenseMailClient,
  ) {}

  private resolveExpiry(input: IssueLicenseDto, now = new Date()): Date | null {
    if (input.isTrial) return addDays(now, input.trialDays ?? 7);
    if (input.expiresAt) return new Date(input.expiresAt);
    if (input.durationDays) return addDays(now, input.durationDays);
    return null;
  }

  async issueLicense(input: IssueLicenseDto, issuedBy: number): Promise<Result<LicenseActionResultDto>> {
    if (!isPlanType(input.plan)) return Err("Nepoznat plan", StatusByCode[ErrorCode.VALIDATION]);
    if (input.sendEmail && !input.issuedToEmail) {
      return Err("Email primaoca je obavezan kada je uključeno slanje licence", StatusByCode[ErrorCode.VALIDATION]);
    }
    if (input.sendEmail && !this.mailClient?.isEnabled()) {
      return Err("Mail servis za licence nije konfigurisan", StatusByCode[ErrorCode.INTERNAL]);
    }
    let created: Result<License> | null = null;
    for (let i = 0; i < 5; i++) {
      created = await this.licenseRepo.create({
        key: makeLicenseKey(),
        plan: input.plan,
        status: "unused",
        maxSubjects: input.maxSubjects ?? null,
        issuedToEmail: input.issuedToEmail ?? null,
        notes: input.notes ?? null,
        discountNote: input.discountNote ?? null,
        isTrial: input.isTrial ?? false,
        trialDays: input.isTrial ? input.trialDays ?? 7 : input.trialDays ?? null,
        issuedBy,
        expiresAt: this.resolveExpiry(input),
        supersedesLicenseId: input.supersedesLicenseId ?? null,
      });
      if (created.ok) break;
    }
    if (!created?.ok) return created ?? Err("Licenca nije kreirana", StatusByCode[ErrorCode.INTERNAL]);
    await this.auditLogger.log(issuedBy, "license_issued", created.value);
    if (input.sendEmail && created.value.issuedToEmail) {
      await this.mailClient?.sendLicenseKey(created.value.issuedToEmail, created.value);
      await this.auditLogger.log(issuedBy, "license_sent", created.value, { to: created.value.issuedToEmail });
    }
    return Ok({ license: created.value, message: "Licenca je izdata" });
  }

  async sendLicense(existing: License, input: SendLicenseDto): Promise<Result<LicenseActionResultDto>> {
    const to = input.to ?? existing.issuedToEmail;
    if (!to) return Err("Email primaoca nije definisan", StatusByCode[ErrorCode.VALIDATION]);
    if (!this.mailClient?.isEnabled()) return Err("Mail servis za licence nije konfigurisan", StatusByCode[ErrorCode.INTERNAL]);
    await this.mailClient?.sendLicenseKey(to, existing);
    await this.auditLogger.log(existing.issuedBy, "license_sent", existing, { to });
    return Ok({ license: existing, message: "Licenca je poslata na mejl" });
  }

  normalizeKey(key: string): string {
    return normalizeLicenseKey(key);
  }

  isValidKeyFormat(key: string): boolean {
    return isValidLicenseKeyFormat(key);
  }
}
