import { IScoreDistributionService } from "../../../Domain/services/scoresheet/IScoreDistributionService";
import { IScoreDistributionRepository, ScoreColumnDefinition } from "../../../Domain/repositories/scoresheet/IScoreDistributionRepository";
import { IScoreSheetBaseRepository } from "../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { IAccessHelper } from "../../../Domain/services/scoresheet/access_helper/IAccessHelper";
import { ScoreColumnDistribution, ScoreDistribution, ScoreHistogramBucket } from "../../../Domain/dto/scoresheet/ScoreDistribution";
import { Result, Ok, Err, ErrCode, resultErrorMessage } from "../../../shared/result";
import { MessageCode, ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { getOrSet } from "../../../Infrastructure/cache/cacheHelper";
import type { ILogger } from "../../../Domain/ports/ILogger";

const DISTRIBUTION_CACHE_TTL_SECONDS = 10 * 60; // 10 minutes — grades change less often within a session than attendance
const BUCKET_COUNT = 10;

function buildBuckets(values: number[], min: number, max: number): ScoreHistogramBucket[] {
  const width = (max - min) / BUCKET_COUNT || 1;
  const buckets: ScoreHistogramBucket[] = Array.from({ length: BUCKET_COUNT }, (_, i) => ({
    bucketStart: min + i * width,
    bucketEnd: min + (i + 1) * width,
    count: 0,
  }));
  for (const v of values) {
    const idx = Math.min(BUCKET_COUNT - 1, Math.max(0, Math.floor((v - min) / width)));
    buckets[idx].count += 1;
  }
  return buckets;
}

function mean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export class ScoreDistributionService implements IScoreDistributionService {
  constructor(
    private readonly distributionRepo: IScoreDistributionRepository,
    private readonly sheetBaseRepo: IScoreSheetBaseRepository,
    private readonly accessHelper: IAccessHelper,
    private readonly logger: ILogger,
  ) {}

  async getDistribution(assistantId: number, sheetId: number, columnId?: number): Promise<Result<ScoreDistribution>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    if (!sheetResult.value) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, sheetResult.value.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);

    const key = `scoresheet-distribution:${sheetId}:${columnId ?? "all"}`;
    try {
      const distribution = await getOrSet<ScoreDistribution>(key, DISTRIBUTION_CACHE_TTL_SECONDS, async () => {
        const result = await this.fetchDistribution(sheetId, columnId);
        if (!result.ok) throw new Error(resultErrorMessage(result.error));
        return result.value;
      });
      return Ok(distribution);
    } catch (e) {
      this.logger.error("[ScoreDistributionService.getDistribution] failed", { sheetId, columnId, error: e });
      return Err("Greška pri učitavanju raspodele ocena", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  private async fetchDistribution(sheetId: number, columnId?: number): Promise<Result<ScoreDistribution>> {
    const columnsResult = await this.distributionRepo.getColumnsBySheet(sheetId);
    if (!columnsResult.ok) return columnsResult;
    const columns = columnId
      ? columnsResult.value.filter((c) => c.columnId === columnId)
      : columnsResult.value;
    if (columns.length === 0) return Ok({ sheetId, columns: [] });

    const [cellsResult, rowCountResult] = await Promise.all([
      this.distributionRepo.getNumericCellValues(sheetId, columns.map((c) => c.columnId)),
      this.distributionRepo.getRowCount(sheetId),
    ]);
    if (!cellsResult.ok) return cellsResult;
    if (!rowCountResult.ok) return rowCountResult;

    const rowCount = rowCountResult.value;
    const valuesByColumn = new Map<number, number[]>();
    for (const cell of cellsResult.value) {
      const parsed = Number.parseFloat(cell.value);
      if (!Number.isFinite(parsed)) continue; // non-numeric-looking values already filtered at the SQL layer, this is defense in depth
      const list = valuesByColumn.get(cell.columnId) ?? [];
      list.push(parsed);
      valuesByColumn.set(cell.columnId, list);
    }

    const columnDistributions: ScoreColumnDistribution[] = columns.map((col) =>
      this.buildColumnDistribution(col, valuesByColumn.get(col.columnId) ?? [], rowCount),
    );

    return Ok({ sheetId, columns: columnDistributions });
  }

  private buildColumnDistribution(col: ScoreColumnDefinition, values: number[], rowCount: number): ScoreColumnDistribution {
    const gradedCount = values.length;
    const ungradedCount = Math.max(0, rowCount - gradedCount);

    const min = col.maxPoints != null ? 0 : (values.length > 0 ? Math.min(...values) : 0);
    const max = col.maxPoints ?? (values.length > 0 ? Math.max(...values) : 0);

    const passThreshold = col.passThreshold ?? (col.maxPoints != null ? col.maxPoints * 0.51 : null);
    const passRate = passThreshold != null && gradedCount > 0
      ? Math.round((values.filter((v) => v >= passThreshold).length / gradedCount) * 100)
      : null;

    return {
      columnId: col.columnId,
      columnName: col.columnName,
      maxPoints: col.maxPoints,
      passThreshold: col.passThreshold,
      gradedCount,
      ungradedCount,
      mean: mean(values),
      median: median(values),
      passRate,
      buckets: gradedCount > 0 ? buildBuckets(values, min, max) : [],
    };
  }
}
