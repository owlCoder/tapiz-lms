import { getValkeyClient } from "../../../Infrastructure/cache/valkeyClient";
import type { IMaintenanceService, MaintenanceState } from "../../../Domain/services/maintenance/IMaintenanceService";
import { cacheKey } from "../../../shared/cacheKey";

const KEY = cacheKey("maintenance", "state");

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
}