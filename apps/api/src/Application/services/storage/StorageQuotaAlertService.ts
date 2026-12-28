import type { IFileStorageProvider } from "../../../Domain/ports/IFileStorageProvider";
import type { IStorageAdminService } from "../../../Domain/services/storage/IStorageAdminService";
import type { StorageQuotaWithUsage } from "../../../Domain/dto/storage/storageDtos";
import type { IStorageQuotaAlertRepository } from "../../../Domain/repositories/storage/IStorageQuotaAlertRepository";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { IFacultyManagerRepository } from "../../../Domain/repositories/admin/IFacultyManagerRepository";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { StorageQuotaAlertMailClient } from "./StorageQuotaAlertMailClient";
import { Ok, type Result } from "../../../shared/result";

/** Matches `lms/faculty:{id}` (with or without a trailing `/subject:...` segment). */
const FACULTY_SCOPE_RE = /^lms\/faculty:(\d+)(?:\/|$)/;

/**
 * Cron-driven (mirrors `LicenseIssuanceService.sendExpiryReminders`'s idempotency pattern):
 * one email per faculty scope on a state *transition* into warning/exceeded — never a daily
 * repeat while sitting at the same level, and no alert at all on a transition back down to
 * "ok" (that's a relief, not an incident). University-bound quotas are skipped: there is no
 * per-university contact/manager table in this schema to notify (see the design discussion —
 * faculty is the operative unit with an actual contact today).
 */
export class StorageQuotaAlertService {
  constructor(
    private readonly fileStorage: Pick<IFileStorageProvider, "disabled">,
    private readonly storageAdminService: Pick<IStorageAdminService, "listQuotas">,
    private readonly alertRepo: IStorageQuotaAlertRepository,
    private readonly facultyRepo: IFacultyRepository,
    private readonly facultyManagerRepo: IFacultyManagerRepository,
    private readonly logger: ILogger,
    private readonly mailClient?: StorageQuotaAlertMailClient,
  ) {}

  async checkAndSendAlerts(): Promise<Result<number>> {
    if (!this.mailClient?.isEnabled() || this.fileStorage.disabled) return Ok(0);

    const quotas = await this.storageAdminService.listQuotas();
    if (!quotas.ok) {
      this.logger.error("Greška pri učitavanju kvota za upozorenje o skladištu", quotas.error);
      return Ok(0);
    }

    // Each scope's alert check/send is independent — Promise.allSettled instead of a
    // sequential for-await so one slow/failing scope doesn't serialize the rest.
    const results = await Promise.allSettled(quotas.value.map((quota) => this.processQuota(quota)));
    const sent = results.filter((r) => r.status === "fulfilled" && r.value).length;
    return Ok(sent);
  }

  private async processQuota(quota: StorageQuotaWithUsage): Promise<boolean> {
    if (quota.usage.state === "ok") {
      // Back under threshold — reset so a future re-crossing alerts again.
      await this.alertRepo.setLastState(quota.scope, "ok");
      return false;
    }

    const match = FACULTY_SCOPE_RE.exec(quota.scope);
    if (!match) return false; // university-bound or unrecognized scope shape — no known contact

    const previous = await this.alertRepo.getLastState(quota.scope);
    if (!previous.ok) return false;
    if (previous.value === quota.usage.state) return false; // already alerted at this state

    const facultyId = Number(match[1]);
    const to = await this.resolveContactEmail(facultyId);
    if (!to) return false;

    try {
      await this.mailClient!.sendQuotaAlert(to, quota.scope, quota.usage.usedPct, quota.usage.state);
      await this.alertRepo.setLastState(quota.scope, quota.usage.state);
      return true;
    } catch (err) {
      this.logger.error(`Slanje upozorenja o skladištu nije uspelo za ${quota.scope}`, err);
      // Leave lastState unset for this transition so the next run retries.
      return false;
    }
  }

  private async resolveContactEmail(facultyId: number): Promise<string | null> {
    const faculty = await this.facultyRepo.findById(facultyId);
    if (faculty.ok && faculty.value?.contactEmail) return faculty.value.contactEmail;

    const managers = await this.facultyManagerRepo.findByFaculty(facultyId);
    if (managers.ok && managers.value[0]) return managers.value[0].email;

    return null;
  }
}
