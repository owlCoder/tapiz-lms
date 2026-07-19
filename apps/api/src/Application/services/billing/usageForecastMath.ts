/**
 * Least-squares linear fit of `values` against `timestamps` (ms since epoch), returning
 * bytes/ms slope and the fitted intercept. Needs at least 2 points; callers must guard n < 2.
 */
function linearFit(timestampsMs: number[], values: number[]): { slopePerMs: number; interceptAtT0: number; t0: number } {
  const n = timestampsMs.length;
  const t0 = timestampsMs[0];
  const xs = timestampsMs.map((t) => t - t0);
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = values.reduce((a, b) => a + b, 0) / n;
  const num = xs.reduce((sum, x, i) => sum + (x - meanX) * (values[i] - meanY), 0);
  const den = xs.reduce((sum, x) => sum + (x - meanX) ** 2, 0);
  const slopePerMs = den === 0 ? 0 : num / den;
  const interceptAtT0 = meanY - slopePerMs * meanX;
  return { slopePerMs, interceptAtT0, t0 };
}

const MS_PER_DAY = 24 * 3600 * 1000;

/**
 * Days from `now` until the linear trend through (capturedAt, storageBytesUsed) points crosses
 * `quotaBytes`. Returns null if fewer than 2 points, no quota, or the trend is flat/shrinking
 * (never crosses — avoids reporting a bogus ETA for a declining or stable metric).
 */
export function daysUntilQuotaExceeded(
  points: { capturedAt: Date; value: number }[],
  quotaBytes: number | null,
  now = new Date(),
): { slopePerDay: number; daysUntilExceeded: number | null } {
  if (points.length < 2 || quotaBytes == null) {
    return { slopePerDay: 0, daysUntilExceeded: null };
  }
  const timestampsMs = points.map((p) => p.capturedAt.getTime());
  const values = points.map((p) => p.value);
  const { slopePerMs, interceptAtT0, t0 } = linearFit(timestampsMs, values);
  const slopePerDay = slopePerMs * MS_PER_DAY;

  if (slopePerMs <= 0) return { slopePerDay, daysUntilExceeded: null };

  const nowValue = interceptAtT0 + slopePerMs * (now.getTime() - t0);
  if (nowValue >= quotaBytes) return { slopePerDay, daysUntilExceeded: 0 };

  const msUntilExceeded = (quotaBytes - nowValue) / slopePerMs;
  return { slopePerDay, daysUntilExceeded: Math.round(msUntilExceeded / MS_PER_DAY) };
}
