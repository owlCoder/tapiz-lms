import type { IPlanDefinitionRepository } from "../../../Domain/repositories/plan/IPlanDefinitionRepository";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { IUniversityRepository } from "../../../Domain/repositories/institution/IUniversityRepository";
import type { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import type { ILicenseRepository } from "../../../Domain/repositories/license/ILicenseRepository";
import type { IUsageSnapshotRepository } from "../../../Domain/repositories/billing/IUsageSnapshotRepository";
import type { HttpStorageUsageClient } from "../../../Infrastructure/storage/HttpStorageUsageClient";
import type { LicenseBoundType } from "../../../Domain/models/License";
import type { BillingAnalyticsDto } from "../../../Domain/dto/billing/billingAnalyticsDtos";
import type { BillingUsageSnapshotDto, UniversityUsageOverviewDto } from "../../../Domain/dto/billing/billingUsageDtos";
import type { BillingUsageForecastDto } from "../../../Domain/dto/billing/billingForecastDtos";
import type { BillingCostSummaryDto } from "../../../Domain/dto/billing/billingCostSummaryDto";
import type { IInvoiceRepository } from "../../../Domain/repositories/billing/IInvoiceRepository";
import { Ok, Err, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { PLAN_LIMITS } from "../../../Domain/plan/planCatalog";
import { bestLicense, resolveStorageQuotaBytes } from "../license/licenseShared";
import { daysUntilQuotaExceeded } from "./usageForecastMath";

const FORECAST_SNAPSHOT_LIMIT = 6;

/**
 * Usage/analytics/forecast half of billing — split out of `InvoiceService` (which stays the
 * public `IInvoiceService` implementation and delegates here) purely to keep each file under
 * the ~300-line guideline. No behavior change: same repos, same queries, same DTOs.
 */
export class BillingUsageService {
  constructor(
    private readonly invoiceRepo: IInvoiceRepository,
    private readonly licenseRepo: ILicenseRepository,
    private readonly planDefinitionRepo: IPlanDefinitionRepository,
    private readonly facultyRepo: IFacultyRepository,
    private readonly universityRepo: IUniversityRepository,
    private readonly studentRepo: IStudentBaseRepository,
    private readonly storageUsageClient: HttpStorageUsageClient,
    private readonly usageSnapshotRepo: IUsageSnapshotRepository,
  ) {}

  async getBillingAnalytics(months: number): Promise<Result<BillingAnalyticsDto>> {
    const now = new Date();
    const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1), 1));
    const fromMonth = from.toISOString().slice(0, 10);
    const yearStart = `${now.getUTCFullYear()}-01-01`;

    const raw = await this.invoiceRepo.getRevenueAnalytics(fromMonth, 10);
    if (!raw.ok) return raw;
    const { months: buckets, byPlan, byBoundType, outstandingTotalMinor, outstandingCount, overdueTotalMinor, allTimePaidTotalMinor, recentPaid } = raw.value;

    const currentMonthPaidMinor = buckets.at(-1)?.paidTotalMinor ?? 0;
    const previousMonthPaidMinor = buckets.at(-2)?.paidTotalMinor ?? 0;
    const momGrowthBps = previousMonthPaidMinor > 0
      ? Math.round(((currentMonthPaidMinor - previousMonthPaidMinor) * 10000) / previousMonthPaidMinor)
      : null;

    const ytdBuckets = buckets.filter((b) => `${b.month}-01` >= yearStart);
    const ytdPaidTotalMinor = ytdBuckets.reduce((sum, b) => sum + b.paidTotalMinor, 0);
    const ytdPaidCount = ytdBuckets.reduce((sum, b) => sum + b.paidCount, 0);

    return Ok({
      currency: "RSD",
      months: buckets,
      byPlan: byPlan.map((r) => ({ plan: r.key, paidTotalMinor: r.paidTotalMinor, paidCount: r.paidCount })),
      byBoundType: byBoundType.map((r) => ({
        boundType: r.key as "faculty" | "university" | null,
        paidTotalMinor: r.paidTotalMinor,
        paidCount: r.paidCount,
      })),
      kpis: {
        currentMonthPaidMinor,
        previousMonthPaidMinor,
        momGrowthBps,
        ytdPaidTotalMinor,
        ytdPaidCount,
        outstandingTotalMinor,
        outstandingCount,
        overdueTotalMinor,
        allTimePaidTotalMinor,
      },
      recentPaid: recentPaid.map((inv) => ({
        id: inv.id,
        number: inv.number,
        buyerName: inv.buyerName,
        plan: inv.plan,
        boundType: inv.boundType,
        totalMinor: inv.totalMinor,
        currency: inv.currency,
        paidAt: inv.paidAt ? new Date(inv.paidAt).toISOString() : "",
      })),
    });
  }

  /** Faculty ids under a binding: the faculty itself, or every faculty of a university (best-effort sum, not a hard cross-tenant JOIN). */
  private async facultyIdsForBinding(boundType: LicenseBoundType, boundId: number): Promise<Result<number[]>> {
    if (boundType === "faculty") return Ok([boundId]);
    const faculties = await this.facultyRepo.findByUniversity(boundId);
    if (!faculties.ok) return faculties;
    return Ok(faculties.value.map((f) => f.id));
  }

  async getUsageSnapshot(boundType: LicenseBoundType, boundId: number): Promise<Result<BillingUsageSnapshotDto>> {
    const binding = boundType === "faculty" ? await this.facultyRepo.findById(boundId) : await this.universityRepo.findById(boundId);
    if (!binding.ok) return binding as Result<BillingUsageSnapshotDto>;
    if (!binding.value) return Err(boundType === "faculty" ? "Fakultet nije pronađen" : "Univerzitet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    const facultyIds = await this.facultyIdsForBinding(boundType, boundId);
    if (!facultyIds.ok) return facultyIds as Result<BillingUsageSnapshotDto>;
    // One grouped count for every faculty under the binding, not one query per faculty.
    const counts = await this.studentRepo.countActiveByFaculties(facultyIds.value);
    if (!counts.ok) return counts as Result<BillingUsageSnapshotDto>;
    const activeStudentCount = facultyIds.value.reduce((sum, id) => sum + (counts.value.get(id) ?? 0), 0);

    const activeLicenses = await this.licenseRepo.findActiveForBinding(boundType, boundId);
    if (!activeLicenses.ok) return activeLicenses as Result<BillingUsageSnapshotDto>;
    const license = bestLicense(activeLicenses.value);
    const planName = license?.plan ?? "starter";
    const planDef = await this.planDefinitionRepo.findByName(planName);
    const planDefaultBytes = planDef.ok ? planDef.value?.maxStorageBytes ?? null : null;
    const storageBytesQuota = resolveStorageQuotaBytes(license, planDefaultBytes);

    // For a university binding, storage may be tracked per-faculty scope (`lms/faculty:<id>`)
    // rather than under the university's own scope — sum both so the snapshot doesn't silently
    // report 0 for a university whose faculties actually hold the usage.
    const scopes = boundType === "faculty"
      ? [`lms/faculty:${boundId}`]
      : [`lms/university:${boundId}`, ...facultyIds.value.map((id) => `lms/faculty:${id}`)];
    const usages = await Promise.allSettled(scopes.map((scope) => this.storageUsageClient.getUsage(scope)));
    // Storage service outage must not block a usage read; a failed scope contributes 0 rather than failing the whole snapshot.
    const storageBytesUsed = usages.reduce((sum, r) => sum + (r.status === "fulfilled" ? r.value.usedBytes : 0), 0);

    const now = new Date();
    const periodStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const periodEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));

    return Ok({
      boundType,
      boundId,
      activeStudentCount,
      storageBytesUsed,
      storageBytesQuota,
      periodStart: periodStart.toISOString(),
      periodEnd: periodEnd.toISOString(),
    });
  }

  /**
   * Faculty-manager "budget/cost" dashboard: current plan + its static list price, storage usage
   * vs. quota (same resolver as `getUsageSnapshot`), and license seats (subjects created vs. the
   * license's `maxSubjects`). University bindings aren't supported here — seats are a per-faculty
   * concept (`InvoiceRepository.getFacultySeatUsage` is faculty-scoped, same as the health-score
   * "license utilization" input it mirrors); the cost dashboard is a faculty_manager-only view.
   */
  async getCostSummary(facultyId: number): Promise<Result<BillingCostSummaryDto>> {
    const snapshot = await this.getUsageSnapshot("faculty", facultyId);
    if (!snapshot.ok) return snapshot as Result<BillingCostSummaryDto>;

    const activeLicenses = await this.licenseRepo.findActiveForBinding("faculty", facultyId);
    if (!activeLicenses.ok) return activeLicenses as Result<BillingCostSummaryDto>;
    const license = bestLicense(activeLicenses.value);
    const plan = license?.plan ?? "starter";

    const seatUsage = await this.invoiceRepo.getFacultySeatUsage(facultyId);
    if (!seatUsage.ok) return seatUsage as Result<BillingCostSummaryDto>;
    // License's own `maxSubjects` override wins if set, else the plan default — same
    // override-then-plan-default precedent `resolveStorageQuotaBytes` uses for storage.
    const seatsQuota = seatUsage.value.maxSubjects ?? (Number.isFinite(PLAN_LIMITS[plan].maxSubjects) ? PLAN_LIMITS[plan].maxSubjects : null);

    return Ok({
      boundType: "faculty",
      boundId: facultyId,
      plan,
      planPrice: PLAN_LIMITS[plan].price,
      storageBytesUsed: snapshot.value.storageBytesUsed,
      storageBytesQuota: snapshot.value.storageBytesQuota,
      seatsUsed: seatUsage.value.subjectsUsed,
      seatsQuota,
    });
  }

  async getUsageForecast(boundType: LicenseBoundType, boundId: number): Promise<Result<BillingUsageForecastDto>> {
    const history = await this.usageSnapshotRepo.findRecent(boundType, boundId, FORECAST_SNAPSHOT_LIMIT);
    if (!history.ok) return history as Result<BillingUsageForecastDto>;

    const points = history.value.map((s) => ({ capturedAt: s.capturedAt, value: s.storageBytesUsed }));
    // Quota can drift between snapshots (plan/license change) — the most recent captured quota
    // is the right one to forecast against, not an average across history.
    const latestQuota = history.value.at(-1)?.storageBytesQuota ?? null;
    const { slopePerDay, daysUntilExceeded } = daysUntilQuotaExceeded(points, latestQuota);

    return Ok({
      boundType,
      boundId,
      sampleSize: history.value.length,
      storageBytesPerDayTrend: slopePerDay,
      daysUntilStorageQuotaExceeded: daysUntilExceeded,
    });
  }

  /**
   * The university row already aggregates all of its faculties (`getUsageSnapshot("university", ...)`
   * sums every faculty's students/storage into the university total — same rollup billing uses).
   * The nested faculty rows are that same total's breakdown, not a separate/independent number —
   * the UI must present them as "university total, broken down by faculty," not as two unrelated figures.
   */
  async getUsageOverview(): Promise<Result<UniversityUsageOverviewDto[]>> {
    const universities = await this.universityRepo.findAll();
    if (!universities.ok) return universities as unknown as Result<UniversityUsageOverviewDto[]>;

    // Every faculty of every university, resolved up front so student counts and storage usage
    // are each fetched exactly once. The previous shape called `getUsageSnapshot` per university
    // *and* again per faculty, so each faculty's students and storage were read twice over.
    const facultyLists = await Promise.all(universities.value.map((u) => this.facultyRepo.findByUniversity(u.id)));
    const allFaculties = facultyLists.flatMap((list) => (list.ok ? list.value : []));
    const allFacultyIds = allFaculties.map((f) => f.id);

    const counts = await this.studentRepo.countActiveByFaculties(allFacultyIds);
    if (!counts.ok) return counts as unknown as Result<UniversityUsageOverviewDto[]>;

    // Storage is per-faculty scope; a university's usage is its own scope plus its faculties'.
    // A failed scope contributes 0 rather than failing the whole overview (same rule as `getUsageSnapshot`).
    const facultyScopes = allFacultyIds.map((id) => `lms/faculty:${id}`);
    const universityScopes = universities.value.map((u) => `lms/university:${u.id}`);
    const settled = await Promise.allSettled(
      [...facultyScopes, ...universityScopes].map((scope) => this.storageUsageClient.getUsage(scope)),
    );
    const usedByScope = new Map<string, number>();
    [...facultyScopes, ...universityScopes].forEach((scope, i) => {
      const r = settled[i];
      usedByScope.set(scope, r.status === "fulfilled" ? r.value.usedBytes : 0);
    });

    const quotas = await Promise.all([
      ...allFacultyIds.map((id) => this.resolveQuotaBytes("faculty", id)),
      ...universities.value.map((u) => this.resolveQuotaBytes("university", u.id)),
    ]);
    const facultyQuota = new Map(allFacultyIds.map((id, i) => [id, quotas[i]]));
    const universityQuota = new Map(universities.value.map((u, i) => [u.id, quotas[allFacultyIds.length + i]]));

    const rows = universities.value.map((u, uIndex) => {
      const list = facultyLists[uIndex];
      const faculties = (list.ok ? list.value : []).map((f) => ({
        facultyId: f.id,
        facultyName: f.name,
        activeStudentCount: counts.value.get(f.id) ?? 0,
        storageBytesUsed: usedByScope.get(`lms/faculty:${f.id}`) ?? 0,
        storageBytesQuota: facultyQuota.get(f.id) ?? null,
      }));

      return {
        universityId: u.id,
        universityName: u.name,
        // The university row is the rollup of its faculties, matching `getUsageSnapshot("university", ...)`.
        activeStudentCount: faculties.reduce((sum, f) => sum + f.activeStudentCount, 0),
        storageBytesUsed: (usedByScope.get(`lms/university:${u.id}`) ?? 0)
          + faculties.reduce((sum, f) => sum + f.storageBytesUsed, 0),
        storageBytesQuota: universityQuota.get(u.id) ?? null,
        faculties,
      };
    });

    return Ok(rows);
  }

  /** Effective storage quota for a binding: the active license's override, else its plan's default. */
  private async resolveQuotaBytes(boundType: LicenseBoundType, boundId: number): Promise<number | null> {
    const activeLicenses = await this.licenseRepo.findActiveForBinding(boundType, boundId);
    if (!activeLicenses.ok) return null;
    const license = bestLicense(activeLicenses.value);
    const planDef = await this.planDefinitionRepo.findByName(license?.plan ?? "starter");
    return resolveStorageQuotaBytes(license, planDef.ok ? planDef.value?.maxStorageBytes ?? null : null);
  }

  async captureUsageSnapshots(): Promise<Result<number>> {
    const activeLicenses = await this.licenseRepo.list({ status: "active" });
    if (!activeLicenses.ok) return activeLicenses as Result<number>;

    const bindings = activeLicenses.value
      .filter((l): l is typeof l & { boundType: LicenseBoundType; boundId: number } => l.boundType != null && l.boundId != null)
      .map((l) => ({ boundType: l.boundType, boundId: l.boundId }));
    // Dedupe: a faculty/university could theoretically show up twice if licenses were ever
    // double-activated for the same binding (shouldn't happen, but the cron must stay idempotent-safe).
    const seen = new Set<string>();
    const uniqueBindings = bindings.filter((b) => {
      const key = `${b.boundType}:${b.boundId}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const snapshots = await Promise.all(uniqueBindings.map((b) => this.getUsageSnapshot(b.boundType, b.boundId)));
    const rows = snapshots
      .filter((s): s is Extract<typeof s, { ok: true }> => s.ok)
      .map((s) => ({
        boundType: s.value.boundType,
        boundId: s.value.boundId,
        activeStudentCount: s.value.activeStudentCount,
        storageBytesUsed: s.value.storageBytesUsed,
        storageBytesQuota: s.value.storageBytesQuota,
      }));

    // One INSERT for the batch: the previous per-binding loop issued a round-trip per active
    // license, which on a `max: 1` pool put this cron near the 60s function limit.
    const saved = await this.usageSnapshotRepo.createMany(rows);
    if (!saved.ok) return saved;
    return Ok(saved.value);
  }
}
