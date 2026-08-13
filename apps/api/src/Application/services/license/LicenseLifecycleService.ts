import type { EffectiveLicenseSnapshot, License, LicenseBoundType } from "../../../Domain/models/License";
import type { ILicenseRepository } from "../../../Domain/repositories/license/ILicenseRepository";
import type { IInvoiceRepository } from "../../../Domain/repositories/billing/IInvoiceRepository";
import type { ActivateLicenseDto, ExtendLicenseDto, IssueLicenseDto, LicenseActionResultDto, RevokeLicenseDto } from "../../../Domain/dto/license/licenseDtos";
import { Ok, ErrCode, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { invalidateLicenseSnapshot, subtractLicenseGracePeriod } from "../../../Infrastructure/cache/licenseCache";
import { addDays } from "./licenseShared";
import { LicenseAuditLogger } from "./LicenseAuditLogger";
import { LicenseSnapshotService } from "./LicenseSnapshotService";
import { LicenseIssuanceService } from "./LicenseIssuanceService";

export class LicenseLifecycleService {
  constructor(
    private readonly licenseRepo: ILicenseRepository,
    private readonly snapshotService: LicenseSnapshotService,
    private readonly issuanceService: LicenseIssuanceService,
    private readonly auditLogger: LicenseAuditLogger,
    private readonly invoiceRepo: IInvoiceRepository,
  ) {}

  async activateLicense(input: ActivateLicenseDto, actorId?: number | null): Promise<Result<LicenseActionResultDto>> {
    const key = this.issuanceService.normalizeKey(input.key);
    if (!this.issuanceService.isValidKeyFormat(key)) return ErrCode(MessageCode.INVALID_LICENSE_KEY);
    const binding = await this.snapshotService.ensureBinding(input.boundType, input.boundId);
    if (!binding.ok) return binding as Result<LicenseActionResultDto>;
    const found = await this.licenseRepo.findByKey(key);
    if (!found.ok) return found;
    if (!found.value) return ErrCode(MessageCode.LICENSE_NOT_FOUND);
    const license = found.value;
    if (license.status === "active" && license.boundType === input.boundType && license.boundId === input.boundId) {
      return Ok({ license, message: "Licenca je već aktivna" });
    }
    if (license.status !== "unused") return ErrCode(MessageCode.LICENSE_NOT_AVAILABLE);

    if (license.supersedesLicenseId) {
      const old = await this.licenseRepo.findById(license.supersedesLicenseId);
      if (old.ok && old.value) {
        await this.licenseRepo.update(old.value.id, { status: "revoked", revokedAt: new Date(), revokedReason: "upgraded" });
        if (old.value.boundType && old.value.boundId) await invalidateLicenseSnapshot(old.value.boundType, old.value.boundId);
      }
    }

    const expiry = license.isTrial ? addDays(new Date(), license.trialDays ?? 7) : license.expiresAt;
    // Conditional on status still being "unused" — guards against a concurrent activateLicense
    // call for the same key winning the race between the check above and this write.
    const updated = await this.licenseRepo.updateIfStatus(license.id, "unused", {
      status: "active",
      boundType: input.boundType,
      boundId: input.boundId,
      activatedAt: new Date(),
      expiresAt: expiry,
      revokedAt: null,
      revokedReason: null,
    });
    if (!updated.ok) return updated;
    if (!updated.value) return ErrCode(MessageCode.LICENSE_NOT_AVAILABLE);
    await this.snapshotService.syncBindingSnapshot(input.boundType, input.boundId);
    await this.auditLogger.log(actorId, "license_activated", updated.value, { boundType: input.boundType, boundId: input.boundId });
    return Ok({ license: updated.value, message: "Licenca je aktivirana" });
  }

  async revokeLicense(existing: License, input: RevokeLicenseDto, actorId: number): Promise<Result<LicenseActionResultDto>> {
    const updated = await this.licenseRepo.update(existing.id, { status: "revoked", revokedAt: new Date(), revokedReason: input.reason ?? "revoked" });
    if (!updated.ok) return updated;
    if (existing.boundType && existing.boundId) await this.snapshotService.syncBindingSnapshot(existing.boundType, existing.boundId);
    await this.auditLogger.log(actorId, "license_revoked", updated.value, { reason: input.reason ?? null });
    return Ok({ license: updated.value, message: "Licenca je poništena" });
  }

  async deactivateLicense(existing: License, actorId: number): Promise<Result<LicenseActionResultDto>> {
    if (existing.status !== "active") return ErrCode(MessageCode.ONLY_ACTIVE_LICENSE_CAN_DEACTIVATE);
    const updated = await this.licenseRepo.update(existing.id, { status: "deactivated", revokedAt: new Date(), revokedReason: "deactivated" });
    if (!updated.ok) return updated;
    if (existing.boundType && existing.boundId) await this.snapshotService.syncBindingSnapshot(existing.boundType, existing.boundId);
    await this.auditLogger.log(actorId, "license_deactivated", updated.value);
    return Ok({ license: updated.value, message: "Licenca je deaktivirana" });
  }

  async reactivateLicense(existing: License, actorId: number): Promise<Result<LicenseActionResultDto>> {
    if (existing.status !== "deactivated") return ErrCode(MessageCode.ONLY_DEACTIVATED_LICENSE_CAN_REACTIVATE);
    const status = existing.boundType && existing.boundId ? "active" : "unused";
    const updated = await this.licenseRepo.update(existing.id, { status, revokedAt: null, revokedReason: null });
    if (!updated.ok) return updated;
    if (updated.value.boundType && updated.value.boundId) await this.snapshotService.syncBindingSnapshot(updated.value.boundType, updated.value.boundId);
    await this.auditLogger.log(actorId, "license_reactivated", updated.value);
    return Ok({ license: updated.value, message: "Licenca je reaktivirana" });
  }

  async extendLicense(existing: License, input: ExtendLicenseDto, actorId: number): Promise<Result<LicenseActionResultDto>> {
    const base = existing.expiresAt && existing.expiresAt > new Date() ? existing.expiresAt : new Date();
    const expiresAt = input.expiresAt ? new Date(input.expiresAt) : addDays(base, input.addDays ?? 0);
    if (Number.isNaN(expiresAt.getTime())) return ErrCode(MessageCode.INVALID_EXPIRY_DATE);
    const updated = await this.licenseRepo.update(existing.id, { expiresAt, status: existing.status === "expired" ? "active" : existing.status });
    if (!updated.ok) return updated;
    if (updated.value.boundType && updated.value.boundId) await this.snapshotService.syncBindingSnapshot(updated.value.boundType, updated.value.boundId);
    await this.auditLogger.log(actorId, "license_extended", updated.value, { expiresAt: expiresAt.toISOString() });
    return Ok({ license: updated.value, message: "Licenca je produžena" });
  }

  async upgradeLicense(id: number, input: IssueLicenseDto, actorId: number): Promise<Result<LicenseActionResultDto>> {
    const issued = await this.issuanceService.issueLicense({ ...input, supersedesLicenseId: id }, actorId);
    if (!issued.ok) return issued;
    await this.auditLogger.log(actorId, "license_upgraded", issued.value.license, { supersedesLicenseId: id });
    return Ok({ license: issued.value.license, message: "Upgrade ključ je izdat" });
  }

  async expireDueLicenses(now = new Date()): Promise<Result<License[]>> {
    const expired = await this.licenseRepo.markExpired(subtractLicenseGracePeriod(now));
    if (!expired.ok) return expired;
    const touched = new Set<string>();
    await Promise.all(
      expired.value.map(async (license) => {
        await this.auditLogger.log(license.issuedBy, "license_expired", license);
        if (license.boundType && license.boundId) touched.add(`${license.boundType}:${license.boundId}`);
      }),
    );
    await Promise.all(
      [...touched].map((item) => {
        const [type, id] = item.split(":");
        return this.snapshotService.syncBindingSnapshot(type as LicenseBoundType, Number(id));
      }),
    );
    return expired;
  }

  async deleteLicense(existing: License, actorId: number): Promise<Result<void>> {
    if (existing.status !== "revoked" && existing.status !== "expired") {
      return ErrCode(MessageCode.ONLY_REVOKED_OR_EXPIRED_LICENSE_CAN_BE_DELETED);
    }
    const invoices = await this.invoiceRepo.list({ licenseId: existing.id });
    if (!invoices.ok) return invoices;
    if (invoices.value.length > 0) return ErrCode(MessageCode.LICENSE_HAS_INVOICES);

    const deleted = await this.licenseRepo.delete(existing.id);
    if (!deleted.ok) return deleted;
    await this.auditLogger.log(actorId, "license_deleted", existing);
    return Ok(undefined);
  }

  getOrSyncCurrentForBinding(boundType: LicenseBoundType, boundId: number): Promise<Result<EffectiveLicenseSnapshot>> {
    return this.snapshotService.getOrSyncCurrentForBinding(boundType, boundId);
  }
}
