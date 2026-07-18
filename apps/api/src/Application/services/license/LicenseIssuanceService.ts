import type { License } from "../../../Domain/models/License";
import type { ILicenseRepository } from "../../../Domain/repositories/license/ILicenseRepository";
import type { IssueLicenseDto, LicenseActionResultDto, SendLicenseDto } from "../../../Domain/dto/license/licenseDtos";
import { isPlanType } from "../../../Domain/types";
import { Err, Ok, ErrCode, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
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
    if (!isPlanType(input.plan)) return ErrCode(MessageCode.UNKNOWN_PLAN);
    if (input.sendEmail && !input.issuedToEmail) {
      return ErrCode(MessageCode.RECIPIENT_EMAIL_REQUIRED);
    }
    if (input.sendEmail && !this.mailClient?.isEnabled()) {
      return ErrCode(MessageCode.LICENSE_MAIL_NOT_CONFIGURED);
    }
    let created: Result<License> | null = null;
    for (let i = 0; i < 5; i++) {
      created = await this.licenseRepo.create({
        key: makeLicenseKey(),
        plan: input.plan,
        status: "unused",
        maxSubjects: input.maxSubjects ?? null,
        maxStorageBytes: input.maxStorageBytes ?? null,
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
    if (!to) return ErrCode(MessageCode.RECIPIENT_EMAIL_NOT_DEFINED);
    if (!this.mailClient?.isEnabled()) return ErrCode(MessageCode.LICENSE_MAIL_NOT_CONFIGURED);
    await this.mailClient?.sendLicenseKey(to, existing);
    await this.auditLogger.log(existing.issuedBy, "license_sent", existing, { to });
    return Ok({ license: existing, message: "Licenca je poslata na mejl" });
  }

  /**
   * Cron-driven (see `adminLicenseRoutes.ts`'s `/send-expiry-reminders`, same CRON_SECRET
   * pattern as `/expire-due`): one reminder email per license expiring within `windowDays`,
   * sent at most once — `findExpiringForReminder` excludes licenses with `lastReminderSentAt`
   * already set, and this only stamps it after a successful send so a mail-service outage
   * leaves the license eligible for the next run instead of silently skipping it forever.
   */
  async sendExpiryReminders(windowDays: number, now = new Date()): Promise<Result<number>> {
    if (!this.mailClient?.isEnabled()) return Ok(0);
    const to = addDays(now, windowDays);
    const due = await this.licenseRepo.findExpiringForReminder(now, to);
    if (!due.ok) return due;

    let sent = 0;
    for (const license of due.value) {
      if (!license.issuedToEmail || !license.expiresAt) continue;
      const daysUntilExpiry = Math.ceil((license.expiresAt.getTime() - now.getTime()) / 86_400_000);
      try {
        await this.mailClient.sendExpiryReminder(license.issuedToEmail, license, daysUntilExpiry);
      } catch {
        continue; // leave lastReminderSentAt unset so the next cron run retries this license
      }
      await this.licenseRepo.update(license.id, { lastReminderSentAt: now });
      sent += 1;
    }
    return Ok(sent);
  }

  normalizeKey(key: string): string {
    return normalizeLicenseKey(key);
  }

  isValidKeyFormat(key: string): boolean {
    return isValidLicenseKeyFormat(key);
  }
}
