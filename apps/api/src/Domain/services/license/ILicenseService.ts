import type { Result } from "../../../shared/result";
import type { License, LicenseBoundType, EffectiveLicenseSnapshot } from "../../models/License";
import type { IssueLicenseDto, ActivateLicenseDto, AdminActivateLicenseDto, ExtendLicenseDto, RevokeLicenseDto, LicenseListQueryDto, LicenseActionResultDto, SendLicenseDto } from "../../dto/license/licenseDtos";

export interface ILicenseService {
  listLicenses(query?: LicenseListQueryDto): Promise<Result<License[]>>;
  getLicense(id: number): Promise<Result<License>>;
  issueLicense(input: IssueLicenseDto, issuedBy: number): Promise<Result<LicenseActionResultDto>>;
  activateLicense(input: ActivateLicenseDto, actorId?: number | null): Promise<Result<LicenseActionResultDto>>;
  adminActivateLicense(input: AdminActivateLicenseDto, actorId: number): Promise<Result<LicenseActionResultDto>>;
  revokeLicense(id: number, input: RevokeLicenseDto, actorId: number): Promise<Result<LicenseActionResultDto>>;
  deactivateLicense(id: number, actorId: number): Promise<Result<LicenseActionResultDto>>;
  reactivateLicense(id: number, actorId: number): Promise<Result<LicenseActionResultDto>>;
  extendLicense(id: number, input: ExtendLicenseDto, actorId: number): Promise<Result<LicenseActionResultDto>>;
  upgradeLicense(id: number, input: IssueLicenseDto, actorId: number): Promise<Result<LicenseActionResultDto>>;
  sendLicense(id: number, input: SendLicenseDto): Promise<Result<LicenseActionResultDto>>;
  deleteLicense(id: number, actorId: number): Promise<Result<void>>;
  getOrSyncCurrentForBinding(boundType: LicenseBoundType, boundId: number): Promise<Result<EffectiveLicenseSnapshot>>;
  expireDueLicenses(now?: Date): Promise<Result<License[]>>;
  /** Sends a one-time expiry-reminder email to licenses expiring within `windowDays`. Returns count sent. */
  sendExpiryReminders(windowDays: number, now?: Date): Promise<Result<number>>;
}
