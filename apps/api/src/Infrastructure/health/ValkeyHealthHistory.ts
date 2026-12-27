import type { HealthHistoryEntry, IHealthHistory } from "../../Domain/ports/IHealthHistory";
import { cacheKey } from "../../shared/cacheKey";
import { withTimeout } from "../../shared/withTimeout";
import { getValkeyClient } from "../cache/valkeyClient";

export const HEALTH_HISTORY_LENGTH = 40;
const HISTORY_KEY = cacheKey("health", "history");
const HISTORY_TTL_SECONDS = 7 * 24 * 3600;
const OPERATION_TIMEOUT_MS = 250;

export class ValkeyHealthHistory implements IHealthHistory {
  async append(entry: HealthHistoryEntry): Promise<void> {
    try {
      const write = getValkeyClient()
        .multi()
        .lpush(HISTORY_KEY, JSON.stringify(entry))
        .ltrim(HISTORY_KEY, 0, HEALTH_HISTORY_LENGTH - 1)
        .expire(HISTORY_KEY, HISTORY_TTL_SECONDS)
        .exec();
      await withTimeout(write, OPERATION_TIMEOUT_MS, "health history write");
    } catch {
      // The status page is still useful without its history.
    }
  }

  async read(): Promise<HealthHistoryEntry[]> {
    try {
      const rows = await withTimeout(
        getValkeyClient().lrange(HISTORY_KEY, 0, HEALTH_HISTORY_LENGTH - 1),
        OPERATION_TIMEOUT_MS,
        "health history read",
      );
      return rows.map((row) => JSON.parse(row) as HealthHistoryEntry).reverse();
    } catch {
      return [];
    }
  }
}
