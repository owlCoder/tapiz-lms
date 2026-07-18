import type { HttpStorageAdminClient, StorageQuotaRow } from "../../../Infrastructure/storage/HttpStorageAdminClient";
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
    private readonly storageAdminClient: HttpStorageAdminClient,
    private readonly alertRepo: IStorageQuotaAlertRepository,
    private readonly facultyRepo: IFacultyRepository,
    private readonly facultyManagerRepo: IFacultyManagerRepository,
    private readonly logger: ILogger,
    private readonly mailClient?: StorageQuotaAlertMailClient,
  ) {}

  async checkAndSendAlerts(): Promise<Result<number>> {
    if (!this.mailClient?.isEnabled()) return Ok(0);

    let quotas: StorageQuotaRow[];
    try {
      quotas = await this.storageAdminClient.listQuotas();
    } catch (err) {
      this.logger.error("Greška pri učitavanju kvota za upozorenje o skladištu", err);
      return Ok(0);
    }

    let sent = 0;
    for (const quota of quotas) {
      if (!quota.usage || quota.usage.state === "ok") {
        // Back under threshold — reset so a future re-crossing alerts again.
        if (quota.usage?.state === "ok") await this.alertRepo.setLastState(quota.scope, "ok");
        continue;
      }

      const match = FACULTY_SCOPE_RE.exec(quota.scope);
      if (!match) continue; // university-bound or unrecognized scope shape — no known contact

      const previous = await this.alertRepo.getLastState(quota.scope);
      if (!previous.ok) continue;
      if (previous.value === quota.usage.state) continue; // already alerted at this state

      const facultyId = Number(match[1]);
      const to = await this.resolveContactEmail(facultyId);
      if (!to) continue;

      try {
        await this.mailClient.sendQuotaAlert(to, quota.scope, quota.usage.usedPct, quota.usage.state);
        await this.alertRepo.setLastState(quota.scope, quota.usage.state);
        sent += 1;
      } catch (err) {
        this.logger.error(`Slanje upozorenja o skladištu nije uspelo za ${quota.scope}`, err);
        // Leave lastState unset for this transition so the next run retries.
      }
    }
    return Ok(sent);
  }

  private async resolveContactEmail(facultyId: number): Promise<string | null> {
    const faculty = await this.facultyRepo.findById(facultyId);
    if (faculty.ok && faculty.value?.contactEmail) return faculty.value.contactEmail;

    const managers = await this.facultyManagerRepo.findByFaculty(facultyId);
    if (managers.ok && managers.value[0]) return managers.value[0].email;

    return null;
  }
}
