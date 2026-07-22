import { getValkeyClient } from "../../../Infrastructure/cache/valkeyClient";
import type { IMaintenanceService, MaintenanceState, ScheduledMaintenanceState } from "../../../Domain/services/maintenance/IMaintenanceService";
import { cacheKey } from "../../../shared/cacheKey";

const KEY = cacheKey("maintenance", "state");
const SCHEDULED_KEY = cacheKey("maintenance", "scheduled");
const MAX_SCHEDULE_HORIZON_MS = 14 * 24 * 60 * 60_000; // 14 days

export class MaintenanceService implements IMaintenanceService {
  private redis() {
    return getValkeyClient();
  }

  async getState(): Promise<MaintenanceState | null> {
    try {
      const raw = await this.redis().get(KEY);
      if (!raw) return null;
      const state = JSON.parse(raw) as MaintenanceState;
      // Guard: already expired but TTL hasn't fired yet
      if (state.expiresAt <= Date.now()) {
        await this.redis().del(KEY);
        return null;
      }
      return state;
    } catch {
      return null;
    }
  }

  async start(durationMinutes: number, activatedBy: number): Promise<MaintenanceState> {
    const clampedMinutes = Math.min(Math.max(1, durationMinutes), 60);
    const expiresAt = Date.now() + clampedMinutes * 60_000;
    const state: MaintenanceState = { expiresAt, activatedBy };
    const ttlSeconds = clampedMinutes * 60 + 10; // slight buffer so key outlives expiresAt
    await this.redis().setex(KEY, ttlSeconds, JSON.stringify(state));
    // Starting immediately supersedes any pending announcement — avoid showing both at once.
    try {
      await this.redis().del(SCHEDULED_KEY);
    } catch {
      // best-effort
    }
    return state;
  }

  async stop(): Promise<void> {
    try {
      await this.redis().del(KEY);
    } catch {
      // ignore
    }
  }

  async isActive(): Promise<boolean> {
    const state = await this.getState();
    return state !== null;
  }

  async getScheduled(): Promise<ScheduledMaintenanceState | null> {
    try {
      const raw = await this.redis().get(SCHEDULED_KEY);
      if (!raw) return null;
      const state = JSON.parse(raw) as ScheduledMaintenanceState;
      const windowEnd = state.scheduledStartAt + state.scheduledDurationMinutes * 60_000;
      if (windowEnd <= Date.now()) {
        await this.redis().del(SCHEDULED_KEY);
        return null;
      }
      return state;
    } catch {
      return null;
    }
  }

  async schedule(scheduledStartAt: number, durationMinutes: number, message: string | null, scheduledBy: number): Promise<ScheduledMaintenanceState> {
    const clampedMinutes = Math.min(Math.max(1, durationMinutes), 60);
    const clampedStartAt = Math.min(scheduledStartAt, Date.now() + MAX_SCHEDULE_HORIZON_MS);
    const state: ScheduledMaintenanceState = {
      scheduledStartAt: clampedStartAt,
      scheduledDurationMinutes: clampedMinutes,
      message,
      scheduledBy,
    };
    const ttlSeconds = Math.ceil((clampedStartAt - Date.now()) / 1000) + clampedMinutes * 60 + 60; // buffer past the window end
    await this.redis().setex(SCHEDULED_KEY, ttlSeconds, JSON.stringify(state));
    return state;
  }

  async cancelScheduled(): Promise<void> {
    try {
      await this.redis().del(SCHEDULED_KEY);
    } catch {
      // ignore
    }
  }
}