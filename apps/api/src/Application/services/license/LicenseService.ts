import type { ILicenseRepository } from "../../../Domain/repositories/license/ILicenseRepository";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { IUniversityRepository } from "../../../Domain/repositories/institution/IUniversityRepository";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import type { ILicenseService } from "../../../Domain/services/license/ILicenseService";
import type { License, LicenseBoundType, EffectiveLicenseSnapshot } from "../../../Domain/models/License";
import type { IssueLicenseDto, ActivateLicenseDto, AdminActivateLicenseDto, ExtendLicenseDto, RevokeLicenseDto, LicenseListQueryDto, LicenseActionResultDto, SendLicenseDto } from "../../../Domain/dto/license/licenseDtos";
import { PLAN_RANK, isPlanType } from "../../../Domain/types";
import type { PlanType } from "../../../Domain/types";
import { Err, Ok, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { getLicenseSnapshot, graceUntil, invalidateLicenseSnapshot, setLicenseSnapshot, subtractLicenseGracePeriod } from "../../../Infrastructure/cache/licenseCache";
import type { LicenseMailClient } from "./LicenseMailClient";

import { isValidLicenseKeyFormat, makeLicenseKey, normalizeLicenseKey } from "../../../Domain/utils/licenseKey";

/** License columns shared by both faculties and universities, written on snapshot sync. */
type LicenseSnapshotColumns = {
  plan: PlanType;
  licenseActive: boolean | null;
  licenseId: number | null;
  licenseExpiresAt: Date | null;
  licenseUpdatedAt: Date;
};

function addDays(base: Date, days: number): Date {
  return new Date(base.getTime() + days * 24 * 3600 * 1000);
}

function snapshotFromLicense(license: License | null): EffectiveLicenseSnapshot {
  if (!license || license.status !== "active") {
    return { plan: "starter", licenseId: null, licenseActive: false, licenseExpiresAt: null, status: "none", isTrial: false, graceUntil: null };
  }
  const g = graceUntil(license.expiresAt);
  return {
    plan: license.plan,
    licenseId: license.id,
    licenseActive: true,
    licenseExpiresAt: license.expiresAt ? license.expiresAt.toISOString() : null,
    status: license.status,
    isTrial: license.isTrial,
    graceUntil: g ? g.toISOString() : null,
  };
}

function bestLicense(licenses: License[], now = new Date()): License | null {
  return licenses
    .filter((l) => l.status === "active" && (!l.expiresAt || (graceUntil(l.expiresAt) ?? l.expiresAt) >= now))
    .sort((a, b) => PLAN_RANK[b.plan] - PLAN_RANK[a.plan])[0] ?? null;
}

export class LicenseService implements ILicenseService {
  constructor(
    private readonly licenseRepo: ILicenseRepository,
    private readonly facultyRepo: IFacultyRepository,
    private readonly universityRepo: IUniversityRepository,
    private readonly mailClient?: LicenseMailClient,
    private readonly auditService?: IAuditService,
  ) {}

  async listLicenses(query?: LicenseListQueryDto): Promise<Result<License[]>> {
    return this.licenseRepo.list(query);
  }

  async getLicense(id: number): Promise<Result<License>> {
    const result = await this.licenseRepo.findById(id);
    if (!result.ok) return result;
    if (!result.value) return Err("Licenca nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(result.value);
  }

  private async log(actorId: number | null | undefined, action: Parameters<IAuditService["log"]>[0]["action"], license: License, meta?: Record<string, unknown>) {
    await this.auditService?.log({
      actorId: actorId ?? 0,
      actorRole: actorId ? "super_admin" : "faculty_manager",
      facultyId: license.boundType === "faculty" ? license.boundId : null,
      action,
      entityType: "license",
      entityId: license.id,
      meta: meta ? JSON.stringify(meta) : undefined,
    });
  }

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
    await this.log(issuedBy, "license_issued", created.value);
    if (input.sendEmail && created.value.issuedToEmail) {
      await this.mailClient?.sendLicenseKey(created.value.issuedToEmail, created.value);
      await this.log(issuedBy, "license_sent", created.value, { to: created.value.issuedToEmail });
    }
    return Ok({ license: created.value, message: "Licenca je izdata" });
  }

  private async ensureBinding(boundType: LicenseBoundType, boundId: number): Promise<Result<void>> {
    const res = boundType === "faculty" ? await this.facultyRepo.findById(boundId) : await this.universityRepo.findById(boundId);
    if (!res.ok) return res as Result<void>;
    if (!res.value) return Err(boundType === "faculty" ? "Fakultet nije pronađen" : "Univerzitet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(undefined);
  }

  private async syncBindingSnapshot(boundType: LicenseBoundType, boundId: number): Promise<Result<EffectiveLicenseSnapshot>> {
    const active = await this.licenseRepo.findActiveForBinding(boundType, boundId);
    if (!active.ok) return active as Result<EffectiveLicenseSnapshot>;
    const best = bestLicense(active.value);
    const snap = snapshotFromLicense(best);
    // Shared license columns on both faculties and universities; assignable to either repo's
    // Partial<Omit<…>> update payload without a cast.
    const data: LicenseSnapshotColumns = {
      plan: snap.plan,
      licenseActive: snap.licenseActive,
      licenseId: snap.licenseId,
      licenseExpiresAt: snap.licenseExpiresAt ? new Date(snap.licenseExpiresAt) : null,
      licenseUpdatedAt: new Date(),
    };
    const updated = boundType === "faculty" ? await this.facultyRepo.update(boundId, data) : await this.universityRepo.update(boundId, data);
    if (!updated.ok) return updated as Result<EffectiveLicenseSnapshot>;
    await setLicenseSnapshot(boundType, boundId, snap);
    return Ok(snap);
  }

  async activateLicense(input: ActivateLicenseDto, actorId?: number | null): Promise<Result<LicenseActionResultDto>> {
    const key = normalizeLicenseKey(input.key);
    if (!isValidLicenseKeyFormat(key)) return Err("Format licencnog ključa nije validan", StatusByCode[ErrorCode.VALIDATION]);
    const binding = await this.ensureBinding(input.boundType, input.boundId);
    if (!binding.ok) return binding as Result<LicenseActionResultDto>;
    const found = await this.licenseRepo.findByKey(key);
    if (!found.ok) return found;
    if (!found.value) return Err("Licenca nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    const license = found.value;
    if (license.status === "active" && license.boundType === input.boundType && license.boundId === input.boundId) {
      return Ok({ license, message: "Licenca je već aktivna" });
    }
    if (license.status !== "unused") return Err("Licenca nije dostupna za aktivaciju", StatusByCode[ErrorCode.VALIDATION]);

    if (license.supersedesLicenseId) {
      const old = await this.licenseRepo.findById(license.supersedesLicenseId);
      if (old.ok && old.value) {
        await this.licenseRepo.update(old.value.id, { status: "revoked", revokedAt: new Date(), revokedReason: "upgraded" });
        if (old.value.boundType && old.value.boundId) await invalidateLicenseSnapshot(old.value.boundType, old.value.boundId);
      }
    }

    const expiry = license.isTrial ? addDays(new Date(), license.trialDays ?? 7) : license.expiresAt;
    const updated = await this.licenseRepo.update(license.id, {
      status: "active",
      boundType: input.boundType,
      boundId: input.boundId,
      activatedAt: new Date(),
      expiresAt: expiry,
      revokedAt: null,
      revokedReason: null,
    });
    if (!updated.ok) return updated;
    await this.syncBindingSnapshot(input.boundType, input.boundId);
    await this.log(actorId, "license_activated", updated.value, { boundType: input.boundType, boundId: input.boundId });
    return Ok({ license: updated.value, message: "Licenca je aktivirana" });
  }

  async adminActivateLicense(input: AdminActivateLicenseDto, actorId: number): Promise<Result<LicenseActionResultDto>> {
    return this.activateLicense(input, actorId);
  }

  async revokeLicense(id: number, input: RevokeLicenseDto, actorId: number): Promise<Result<LicenseActionResultDto>> {
    const existing = await this.getLicense(id);
    if (!existing.ok) return existing;
    const updated = await this.licenseRepo.update(id, { status: "revoked", revokedAt: new Date(), revokedReason: input.reason ?? "revoked" });
    if (!updated.ok) return updated;
    if (existing.value.boundType && existing.value.boundId) await this.syncBindingSnapshot(existing.value.boundType, existing.value.boundId);
    await this.log(actorId, "license_revoked", updated.value, { reason: input.reason ?? null });
    return Ok({ license: updated.value, message: "Licenca je poništena" });
  }

  async deactivateLicense(id: number, actorId: number): Promise<Result<LicenseActionResultDto>> {
    const existing = await this.getLicense(id);
    if (!existing.ok) return existing;
    if (existing.value.status !== "active") return Err("Samo aktivna licenca može da se deaktivira", StatusByCode[ErrorCode.VALIDATION]);
    const updated = await this.licenseRepo.update(id, { status: "deactivated", revokedAt: new Date(), revokedReason: "deactivated" });
    if (!updated.ok) return updated;
    if (existing.value.boundType && existing.value.boundId) await this.syncBindingSnapshot(existing.value.boundType, existing.value.boundId);
    await this.log(actorId, "license_deactivated", updated.value);
    return Ok({ license: updated.value, message: "Licenca je deaktivirana" });
  }

  async reactivateLicense(id: number, actorId: number): Promise<Result<LicenseActionResultDto>> {
    const existing = await this.getLicense(id);
    if (!existing.ok) return existing;
    if (existing.value.status !== "deactivated") return Err("Samo deaktivirana licenca može da se reaktivira", StatusByCode[ErrorCode.VALIDATION]);
    const status = existing.value.boundType && existing.value.boundId ? "active" : "unused";
    const updated = await this.licenseRepo.update(id, { status, revokedAt: null, revokedReason: null });
    if (!updated.ok) return updated;
    if (updated.value.boundType && updated.value.boundId) await this.syncBindingSnapshot(updated.value.boundType, updated.value.boundId);
    await this.log(actorId, "license_reactivated", updated.value);
    return Ok({ license: updated.value, message: "Licenca je reaktivirana" });
  }

  async extendLicense(id: number, input: ExtendLicenseDto, actorId: number): Promise<Result<LicenseActionResultDto>> {
    const existing = await this.getLicense(id);
    if (!existing.ok) return existing;
    const base = existing.value.expiresAt && existing.value.expiresAt > new Date() ? existing.value.expiresAt : new Date();
    const expiresAt = input.expiresAt ? new Date(input.expiresAt) : addDays(base, input.addDays ?? 0);
    if (Number.isNaN(expiresAt.getTime())) return Err("Datum isteka nije validan", StatusByCode[ErrorCode.VALIDATION]);
    const updated = await this.licenseRepo.update(id, { expiresAt, status: existing.value.status === "expired" ? "active" : existing.value.status });
    if (!updated.ok) return updated;
    if (updated.value.boundType && updated.value.boundId) await this.syncBindingSnapshot(updated.value.boundType, updated.value.boundId);
    await this.log(actorId, "license_extended", updated.value, { expiresAt: expiresAt.toISOString() });
    return Ok({ license: updated.value, message: "Licenca je produžena" });
  }

  async upgradeLicense(id: number, input: IssueLicenseDto, actorId: number): Promise<Result<LicenseActionResultDto>> {
    const old = await this.getLicense(id);
    if (!old.ok) return old;
    const issued = await this.issueLicense({ ...input, supersedesLicenseId: id }, actorId);
    if (!issued.ok) return issued;
    await this.log(actorId, "license_upgraded", issued.value.license, { supersedesLicenseId: id });
    return Ok({ license: issued.value.license, message: "Upgrade ključ je izdat" });
  }

  async sendLicense(id: number, input: SendLicenseDto): Promise<Result<LicenseActionResultDto>> {
    const existing = await this.getLicense(id);
    if (!existing.ok) return existing;
    const to = input.to ?? existing.value.issuedToEmail;
    if (!to) return Err("Email primaoca nije definisan", StatusByCode[ErrorCode.VALIDATION]);
    if (!this.mailClient?.isEnabled()) return Err("Mail servis za licence nije konfigurisan", StatusByCode[ErrorCode.INTERNAL]);
    await this.mailClient?.sendLicenseKey(to, existing.value);
    await this.log(existing.value.issuedBy, "license_sent", existing.value, { to });
    return Ok({ license: existing.value, message: "Licenca je poslata na mejl" });
  }

  async getCurrentForBinding(boundType: LicenseBoundType, boundId: number): Promise<Result<EffectiveLicenseSnapshot>> {
    const cached = await getLicenseSnapshot(boundType, boundId);
    if (cached) return Ok(cached);

    const binding = await this.ensureBinding(boundType, boundId);
    if (!binding.ok) return binding as Result<EffectiveLicenseSnapshot>;
    return this.syncBindingSnapshot(boundType, boundId);
  }

  async expireDueLicenses(now = new Date()): Promise<Result<License[]>> {
    const expired = await this.licenseRepo.markExpired(subtractLicenseGracePeriod(now));
    if (!expired.ok) return expired;
    const touched = new Set<string>();
    for (const license of expired.value) {
      await this.log(license.issuedBy, "license_expired", license);
      if (license.boundType && license.boundId) touched.add(`${license.boundType}:${license.boundId}`);
    }
    for (const item of touched) {
      const [type, id] = item.split(":");
      await this.syncBindingSnapshot(type as LicenseBoundType, Number(id));
    }
    return expired;
  }
}
