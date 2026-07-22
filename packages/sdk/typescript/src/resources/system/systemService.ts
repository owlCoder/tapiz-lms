// API calls for server-side maintenance mode (status polling + start/stop).
import { systemApi } from "../../client/generatedApi";

/**
 * Delegates to the generated `SystemApi` client (`client/generatedApi.ts`), wired onto the
 * same `apiClient` singleton as `auth`/`institution`/`news` — bearer auth and baseURL are
 * already handled by `apiClient`'s interceptors, so callers don't need to read the token
 * from storage or set headers manually. `maintenanceStatus` is safe to call unauthenticated
 * (the route itself is public); the interceptor simply omits the header when there's no token.
 */
export const systemService = {
  getMaintenanceStatus: () => systemApi.maintenanceStatus(),
  startMaintenance: (durationMinutes: number) => systemApi.maintenanceStart({ durationMinutes }),
  stopMaintenance: () => systemApi.maintenanceStop(),
  scheduleMaintenance: (scheduledStartAt: number, scheduledDurationMinutes: number, message?: string | null) =>
    systemApi.maintenanceSchedule({ scheduledStartAt, scheduledDurationMinutes, message }),
  cancelScheduledMaintenance: () => systemApi.maintenanceCancelSchedule(),
};
