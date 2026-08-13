import type { ILicenseRepository } from "../../../Domain/repositories/license/ILicenseRepository";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { IUniversityRepository } from "../../../Domain/repositories/institution/IUniversityRepository";
import type { IPlanDefinitionRepository } from "../../../Domain/repositories/plan/IPlanDefinitionRepository";
import type { IInvoiceRepository } from "../../../Domain/repositories/billing/IInvoiceRepository";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import type { ILicenseService } from "../../../Domain/services/license/ILicenseService";
import type { License, LicenseBoundType, EffectiveLicenseSnapshot } from "../../../Domain/models/License";
import type { IssueLicenseDto, ActivateLicenseDto, AdminActivateLicenseDto, ExtendLicenseDto, RevokeLicenseDto, LicenseListQueryDto, LicenseActionResultDto, SendLicenseDto } from "../../../Domain/dto/license/licenseDtos";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { Ok, ErrCode, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { LicenseMailClient } from "./LicenseMailClient";
import type { HttpStorageAdminClient } from "../../../Infrastructure/storage/HttpStorageAdminClient";
import { LicenseAuditLogger } from "./LicenseAuditLogger";
import { LicenseIssuanceService } from "./LicenseIssuanceService";
import { LicenseLifecycleService } from "./LicenseLifecycleService";
import { LicenseSnapshotService } from "./LicenseSnapshotService";

export class LicenseService implements ILicenseService {
  private readonly auditLogger: LicenseAuditLogger;
  private readonly snapshotService: LicenseSnapshotService;
  private readonly issuanceService: LicenseIssuanceService;
  private readonly lifecycleService: LicenseLifecycleService;

  constructor(
    private readonly licenseRepo: ILicenseRepository,
    facultyRepo: IFacultyRepository,
    universityRepo: IUniversityRepository,
    planDefinitionRepo: IPlanDefinitionRepository,
    storageAdminClient: HttpStorageAdminClient,
    logger: ILogger,
    invoiceRepo: IInvoiceRepository,
    mailClient?: LicenseMailClient,
    auditService?: IAuditService,
  ) {
    this.auditLogger = new LicenseAuditLogger(auditService);
    this.snapshotService = new LicenseSnapshotService(licenseRepo, facultyRepo, universityRepo, planDefinitionRepo, storageAdminClient, logger);
    this.issuanceService = new LicenseIssuanceService(licenseRepo, this.auditLogger, mailClient);
    this.lifecycleService = new LicenseLifecycleService(
      licenseRepo,
      this.snapshotService,
      this.issuanceService,
      this.auditLogger,
      invoiceRepo,
    );
  }

  async listLicenses(query?: LicenseListQueryDto): Promise<Result<License[]>> {
    return this.licenseRepo.list(query);
  }

  async getLicense(id: number): Promise<Result<License>> {
    const result = await this.licenseRepo.findById(id);
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.LICENSE_NOT_FOUND);
    return Ok(result.value);
  }

  async issueLicense(input: IssueLicenseDto, issuedBy: number): Promise<Result<LicenseActionResultDto>> {
    return this.issuanceService.issueLicense(input, issuedBy);
  }

  async activateLicense(input: ActivateLicenseDto, actorId?: number | null): Promise<Result<LicenseActionResultDto>> {
    return this.lifecycleService.activateLicense(input, actorId);
  }

  async adminActivateLicense(input: AdminActivateLicenseDto, actorId: number): Promise<Result<LicenseActionResultDto>> {
    return this.activateLicense(input, actorId);
  }

  async revokeLicense(id: number, input: RevokeLicenseDto, actorId: number): Promise<Result<LicenseActionResultDto>> {
    const existing = await this.getLicense(id);
    if (!existing.ok) return existing;
    return this.lifecycleService.revokeLicense(existing.value, input, actorId);
  }

  async deactivateLicense(id: number, actorId: number): Promise<Result<LicenseActionResultDto>> {
    const existing = await this.getLicense(id);
    if (!existing.ok) return existing;
    return this.lifecycleService.deactivateLicense(existing.value, actorId);
  }

  async reactivateLicense(id: number, actorId: number): Promise<Result<LicenseActionResultDto>> {
    const existing = await this.getLicense(id);
    if (!existing.ok) return existing;
    return this.lifecycleService.reactivateLicense(existing.value, actorId);
  }

  async extendLicense(id: number, input: ExtendLicenseDto, actorId: number): Promise<Result<LicenseActionResultDto>> {
    const existing = await this.getLicense(id);
    if (!existing.ok) return existing;
    return this.lifecycleService.extendLicense(existing.value, input, actorId);
  }

  async upgradeLicense(id: number, input: IssueLicenseDto, actorId: number): Promise<Result<LicenseActionResultDto>> {
    const existing = await this.getLicense(id);
    if (!existing.ok) return existing;
    return this.lifecycleService.upgradeLicense(id, input, actorId);
  }

  async sendLicense(id: number, input: SendLicenseDto): Promise<Result<LicenseActionResultDto>> {
    const existing = await this.getLicense(id);
    if (!existing.ok) return existing;
    return this.issuanceService.sendLicense(existing.value, input);
  }

  async deleteLicense(id: number, actorId: number): Promise<Result<void>> {
    const existing = await this.getLicense(id);
    if (!existing.ok) return existing;
    return this.lifecycleService.deleteLicense(existing.value, actorId);
  }

  async getOrSyncCurrentForBinding(boundType: LicenseBoundType, boundId: number): Promise<Result<EffectiveLicenseSnapshot>> {
    return this.lifecycleService.getOrSyncCurrentForBinding(boundType, boundId);
  }

  async expireDueLicenses(now = new Date()): Promise<Result<License[]>> {
    return this.lifecycleService.expireDueLicenses(now);
  }

  async sendExpiryReminders(windowDays: number, now = new Date()): Promise<Result<number>> {
    return this.issuanceService.sendExpiryReminders(windowDays, now);
  }
}
